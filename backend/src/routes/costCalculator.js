import express from 'express';
import { authenticate } from '../middleware/auth.js';
import db from '../db/database.js';

const router = express.Router();

/**
 * Calculate medical costs
 * Formula: Actual cost = Treatment cost + Insurance cost - Insurance reimbursement
 */
router.post('/calculate', authenticate, async (req, res, next) => {
  try {
    const {
      medicalCostId,        // Medical cost ID
      insuranceProductId,   // Insurance product ID (optional)
      userAge,              // User age
      isStudent = false,    // Is student
      isFamily = false,     // Is family
      yearsOfInsurance = 1  // Years of insurance
    } = req.body;

    // Validate required parameters
    if (!medicalCostId || !userAge) {
      return res.status(400).json({
        success: false,
        error: { message: 'Missing required parameters: medicalCostId and userAge' }
      });
    }

    // Query medical cost data
    const medicalCost = db.prepare('SELECT * FROM medical_costs WHERE id = ?').get(medicalCostId);
    
    // If medical cost record not found
    if (!medicalCost) {
      // If no insurance product ID provided, cannot calculate any cost
      if (!insuranceProductId) {
        return res.status(404).json({
          success: false,
          error: { message: 'Medical cost record not found and insurance product ID not provided' }
        });
      }

      // Only calculate insurance cost (insurance cost - insurance reimbursement)
      const insurance = db.prepare('SELECT * FROM insurance_products WHERE id = ?').get(insuranceProductId);
      
      if (!insurance) {
        return res.status(404).json({
          success: false,
          error: { message: 'Insurance product not found' }
        });
      }

      // Check age restrictions
      if (insurance.min_age && userAge < insurance.min_age) {
        return res.status(400).json({
          success: false,
          error: { message: `This insurance requires minimum age of ${insurance.min_age} years` }
        });
      }

      if (insurance.max_age && userAge > insurance.max_age) {
        return res.status(400).json({
          success: false,
          error: { message: `This insurance requires maximum age of ${insurance.max_age} years` }
        });
      }

      // Calculate insurance premium
      let monthlyPremium = insurance.base_premium;
      const discounts = [];

      if (isStudent && insurance.student_discount > 0) {
        const discount = monthlyPremium * insurance.student_discount;
        monthlyPremium -= discount;
        discounts.push({
          type: 'Student Discount',
          percentage: `${(insurance.student_discount * 100).toFixed(0)}%`,
          amount: discount
        });
      }

      if (isFamily && insurance.family_discount > 0) {
        const discount = monthlyPremium * insurance.family_discount;
        monthlyPremium -= discount;
        discounts.push({
          type: 'Family Discount',
          percentage: `${(insurance.family_discount * 100).toFixed(0)}%`,
          amount: discount
        });
      }

      const annualPremium = monthlyPremium * 12;
      const totalPremiumCost = annualPremium * yearsOfInsurance;

      // Return insurance cost only calculation
      return res.json({
        success: true,
        data: {
          type: 'insurance_cost_only',
          message: 'No specific medical cost data found, calculating insurance cost only',
          insuranceInfo: {
            name: insurance.name,
            provider: insurance.provider,
            type: insurance.type,
            basePremium: `$${insurance.base_premium.toFixed(2)}/mo`,
            monthlyPremium: `$${monthlyPremium.toFixed(2)}/mo`,
            annualPremium: `$${annualPremium.toFixed(2)}/yr`,
            yearsOfInsurance: yearsOfInsurance,
            discountsApplied: discounts
          },
          costBreakdown: {
            title: `Insurance Cost Calculation (${yearsOfInsurance} years)`,
            items: [
              {
                item: 'Base Monthly Premium',
                amount: insurance.base_premium,
                note: 'Standard monthly premium for insurance product'
              },
              ...discounts.map(d => ({
                item: d.type,
                amount: -d.amount,
                note: `Discount ${d.percentage}`
              })),
              {
                item: 'Monthly Premium After Discount',
                amount: monthlyPremium,
                note: 'Actual monthly premium after applying discounts'
              },
              {
                item: `Total Insurance Cost (${yearsOfInsurance} years)`,
                amount: totalPremiumCost,
                note: `$${monthlyPremium.toFixed(2)} × 12 × ${yearsOfInsurance}`
              }
            ],
            totalCost: totalPremiumCost,
            summary: `Purchase ${yearsOfInsurance} years insurance, total cost $${totalPremiumCost.toFixed(2)}`
          },
          potentialCoverage: {
            excessAmount: `$${insurance.excess_amount || 0}`,
            annualLimit: insurance.annual_limit ? `$${insurance.annual_limit}` : 'Unlimited',
            coverageTypes: {
              hospital: insurance.coverage_hospital === 1,
              dental: insurance.coverage_dental === 1,
              optical: insurance.coverage_optical === 1,
              physio: insurance.coverage_physio === 1,
              extras: insurance.coverage_extras === 1
            },
            note: 'Medical types covered by this insurance'
          }
        }
      });
    }

    let calculation = {
      medicalInfo: {
        name: medicalCost.condition_name,
        category: medicalCost.condition_category,
        treatmentType: medicalCost.treatment_type,
        description: medicalCost.description
      },
      scenario1_noInsurance: null,  // No insurance scenario
      scenario2_withInsurance: null, // With insurance scenario
      comparison: null               // Comparison analysis
    };

    // ========== Scenario 1: No Insurance ==========
    const publicCost = medicalCost.public_hospital_cost || 0;
    const privateCost = medicalCost.private_hospital_cost || 0;
    const medicareRebate = medicalCost.medicare_rebate || 0;

    calculation.scenario1_noInsurance = {
      title: 'Scenario 1: No Insurance (Using Public Hospital)',
      breakdown: [
        {
          item: 'Treatment Cost (Public Hospital)',
          amount: publicCost,
          note: publicCost === 0 ? 'Fully covered by Medicare' : 'Public hospital cost'
        },
        {
          item: 'Medicare Rebate',
          amount: -medicareRebate,
          note: medicareRebate > 0 ? 'Government medical rebate' : 'Not applicable'
        }
      ],
      subtotal: publicCost - medicareRebate,
      totalCost: publicCost - medicareRebate,
      summary: `Using public hospital, no additional insurance cost, out-of-pocket $${(publicCost - medicareRebate).toFixed(2)}`
    };

    // Private hospital no insurance scenario
    const privateNoInsuranceTotal = privateCost - medicareRebate;
    calculation.scenario1_noInsurance.privateAlternative = {
      title: 'Scenario 1 Alternative: No Insurance (Using Private Hospital)',
      breakdown: [
        {
          item: 'Treatment Cost (Private Hospital)',
          amount: privateCost,
          note: 'Private hospital: choose doctor, single room, faster appointment'
        },
        {
          item: 'Medicare Rebate',
          amount: -medicareRebate,
          note: medicareRebate > 0 ? 'Government medical rebate' : 'Not applicable'
        }
      ],
      subtotal: privateNoInsuranceTotal,
      totalCost: privateNoInsuranceTotal,
      summary: `Using private hospital, out-of-pocket $${privateNoInsuranceTotal.toFixed(2)}`
    };

    // ========== Scenario 2: With Insurance (if insurance product ID provided) ==========
    if (insuranceProductId) {
      const insurance = db.prepare('SELECT * FROM insurance_products WHERE id = ?').get(insuranceProductId);
      
      if (!insurance) {
        return res.status(404).json({
          success: false,
          error: { message: 'Insurance product not found' }
        });
      }

      // Check age eligibility
      if (insurance.min_age && userAge < insurance.min_age) {
        return res.status(400).json({
          success: false,
          error: { message: `This insurance requires minimum age of ${insurance.min_age} years` }
        });
      }

      if (insurance.max_age && userAge > insurance.max_age) {
        return res.status(400).json({
          success: false,
          error: { message: `This insurance requires maximum age of ${insurance.max_age} years` }
        });
      }

      // Calculate insurance premium
      let monthlyPremium = insurance.base_premium;
      const discounts = [];

      // Student discount
      if (isStudent && insurance.student_discount > 0) {
        const discount = monthlyPremium * insurance.student_discount;
        monthlyPremium -= discount;
        discounts.push({
          type: 'Student Discount',
          percentage: `${(insurance.student_discount * 100).toFixed(0)}%`,
          amount: -discount
        });
      }

      // Family discount
      if (isFamily && insurance.family_discount > 0) {
        const discount = monthlyPremium * insurance.family_discount;
        monthlyPremium -= discount;
        discounts.push({
          type: 'Family Discount',
          percentage: `${(insurance.family_discount * 100).toFixed(0)}%`,
          amount: -discount
        });
      }

      const annualPremium = monthlyPremium * 12;
      const totalPremiumCost = annualPremium * yearsOfInsurance;

      // Calculate insurance reimbursement
      const excessAmount = insurance.excess_amount || 0; // Excess
      const insuranceCoverage = medicalCost.out_of_pocket_with_insurance || 0; // Out-of-pocket with insurance
      const insurancePayment = privateCost - insuranceCoverage - excessAmount - medicareRebate;

      // Build detailed breakdown
      calculation.scenario2_withInsurance = {
        title: `Scenario 2: Purchase Insurance (${insurance.name})`,
        insuranceInfo: {
          name: insurance.name,
          provider: insurance.provider,
          type: insurance.type,
          monthlyPremium: monthlyPremium.toFixed(2),
          annualPremium: annualPremium.toFixed(2),
          discountsApplied: discounts
        },
        breakdown: [
          {
            item: 'Treatment Cost (Private Hospital)',
            amount: privateCost,
            note: 'Choose private hospital, enjoy better service'
          },
          {
            item: 'Medicare Rebate',
            amount: -medicareRebate,
            note: medicareRebate > 0 ? 'Government medical rebate' : 'Not applicable'
          },
          {
            item: 'Insurance Company Reimbursement',
            amount: -insurancePayment,
            note: 'Insurance covers part of medical costs'
          },
          {
            item: 'Excess Out-of-Pocket',
            amount: excessAmount,
            note: 'One-time excess required by insurance company'
          },
          {
            item: `Insurance Cost (${yearsOfInsurance} years)`,
            amount: totalPremiumCost,
            note: `Monthly premium $${monthlyPremium.toFixed(2)} × 12 × ${yearsOfInsurance} years`
          }
        ],
        subtotal: privateCost - medicareRebate - insurancePayment + excessAmount + totalPremiumCost,
        totalCost: privateCost - medicareRebate - insurancePayment + excessAmount + totalPremiumCost,
        summary: `Purchase insurance and use private hospital, total cost $${(privateCost - medicareRebate - insurancePayment + excessAmount + totalPremiumCost).toFixed(2)}`
      };

      // ========== Comparison Analysis ==========
      const noInsurancePublicCost = calculation.scenario1_noInsurance.totalCost;
      const noInsurancePrivateCost = calculation.scenario1_noInsurance.privateAlternative.totalCost;
      const withInsuranceCost = calculation.scenario2_withInsurance.totalCost;

      calculation.comparison = {
        scenarios: [
          {
            scenario: 'No Insurance + Public Hospital',
            totalCost: noInsurancePublicCost,
            pros: ['Completely free or very low cost', 'Covered by Medicare'],
            cons: ['Long waiting times', 'Cannot choose doctor', 'May be shared room']
          },
          {
            scenario: 'No Insurance + Private Hospital',
            totalCost: noInsurancePrivateCost,
            pros: ['Can choose doctor', 'Single room', 'Fast appointment'],
            cons: ['Very high cost', `Need to pay $${noInsurancePrivateCost.toFixed(2)} out-of-pocket`]
          },
          {
            scenario: `With Insurance (${yearsOfInsurance} years) + Private Hospital`,
            totalCost: withInsuranceCost,
            pros: ['All advantages of private hospital', 'Significantly reduce out-of-pocket costs', 'Peace of mind'],
            cons: [`Need to pay insurance premium $${totalPremiumCost.toFixed(2)}`]
          }
        ],
        savings: {
          vsPrivateNoInsurance: noInsurancePrivateCost - withInsuranceCost,
          vsPublic: withInsuranceCost - noInsurancePublicCost
        },
        recommendation: null
      };

      // Generate recommendation
      if (withInsuranceCost < noInsurancePrivateCost * 0.5) {
        calculation.comparison.recommendation = {
          choice: 'Strongly Recommend Purchasing Insurance',
          reason: `Compared to private hospital without insurance, you can save $${calculation.comparison.savings.vsPrivateNoInsurance.toFixed(2)}. Even considering insurance costs, total expenses are significantly reduced.`,
          rating: '⭐⭐⭐⭐⭐'
        };
      } else if (withInsuranceCost < noInsurancePrivateCost * 0.8) {
        calculation.comparison.recommendation = {
          choice: 'Recommend Purchasing Insurance',
          reason: `You can save $${calculation.comparison.savings.vsPrivateNoInsurance.toFixed(2)} and enjoy private hospital services.`,
          rating: '⭐⭐⭐⭐'
        };
      } else if (withInsuranceCost < noInsurancePrivateCost) {
        calculation.comparison.recommendation = {
          choice: 'Consider Purchasing Insurance',
          reason: 'Minor cost savings, mainly gain convenience of private hospital treatment.',
          rating: '⭐⭐⭐'
        };
      } else {
        calculation.comparison.recommendation = {
          choice: 'Recommend Using Public Hospital',
          reason: `Public hospital is free or very low cost ($${noInsurancePublicCost.toFixed(2)}), purchasing insurance total cost is actually higher.`,
          rating: '⭐⭐'
        };
      }
    }

    res.json({
      success: true,
      data: calculation
    });

  } catch (error) {
    console.error('Cost calculation error:', error);
    next(error);
  }
});

/**
 * Calculate total cost for multiple medical items in bulk
 */
router.post('/calculate-multiple', authenticate, async (req, res, next) => {
  try {
    const {
      medicalCostIds,       // Array of medical cost IDs
      insuranceProductId,   // Insurance product ID (optional)
      userAge,
      isStudent = false,
      isFamily = false,
      yearsOfInsurance = 1
    } = req.body;

    if (!medicalCostIds || !Array.isArray(medicalCostIds) || medicalCostIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: { message: 'Please provide at least one medical cost ID' }
      });
    }

    if (!userAge) {
      return res.status(400).json({
        success: false,
        error: { message: 'Missing required parameter: userAge' }
      });
    }

    // Query all medical costs
    const placeholders = medicalCostIds.map(() => '?').join(',');
    const medicalCosts = db.prepare(
      `SELECT * FROM medical_costs WHERE id IN (${placeholders})`
    ).all(...medicalCostIds);

    if (medicalCosts.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Medical cost records not found' }
      });
    }

    // Calculate total medical costs
    let totalPrivateCost = 0;
    let totalPublicCost = 0;
    let totalMedicareRebate = 0;
    let totalWithInsuranceOutOfPocket = 0;
    const medicalItems = [];

    medicalCosts.forEach(cost => {
      totalPrivateCost += cost.private_hospital_cost || 0;
      totalPublicCost += cost.public_hospital_cost || 0;
      totalMedicareRebate += cost.medicare_rebate || 0;
      totalWithInsuranceOutOfPocket += cost.out_of_pocket_with_insurance || 0;
      
      medicalItems.push({
        name: cost.condition_name,
        privateCost: cost.private_hospital_cost,
        publicCost: cost.public_hospital_cost,
        withInsurance: cost.out_of_pocket_with_insurance
      });
    });

    let result = {
      medicalItems: medicalItems,
      itemCount: medicalCosts.length,
      scenario1_noInsurance: null,
      scenario2_withInsurance: null,
      comparison: null
    };

    // Scenario 1: No Insurance
    result.scenario1_noInsurance = {
      public: {
        title: 'Public Hospital (No Insurance)',
        totalMedicalCost: totalPublicCost,
        medicareRebate: -totalMedicareRebate,
        totalOutOfPocket: totalPublicCost - totalMedicareRebate,
        summary: `Total Out-of-Pocket: $${(totalPublicCost - totalMedicareRebate).toFixed(2)}`
      },
      private: {
        title: 'Private Hospital (No Insurance)',
        totalMedicalCost: totalPrivateCost,
        medicareRebate: -totalMedicareRebate,
        totalOutOfPocket: totalPrivateCost - totalMedicareRebate,
        summary: `Total Out-of-Pocket: $${(totalPrivateCost - totalMedicareRebate).toFixed(2)}`
      }
    };

    // Scenario 2: With Insurance
    if (insuranceProductId) {
      const insurance = db.prepare('SELECT * FROM insurance_products WHERE id = ?').get(insuranceProductId);
      
      if (!insurance) {
        return res.status(404).json({
          success: false,
          error: { message: 'Insurance product not found' }
        });
      }

      // Calculate insurance premium
      let monthlyPremium = insurance.base_premium;
      const discounts = [];

      if (isStudent && insurance.student_discount > 0) {
        const discount = monthlyPremium * insurance.student_discount;
        monthlyPremium -= discount;
        discounts.push({
          type: 'Student Discount',
          percentage: `${(insurance.student_discount * 100).toFixed(0)}%`,
          amount: discount
        });
      }

      if (isFamily && insurance.family_discount > 0) {
        const discount = monthlyPremium * insurance.family_discount;
        monthlyPremium -= discount;
        discounts.push({
          type: 'Family Discount',
          percentage: `${(insurance.family_discount * 100).toFixed(0)}%`,
          amount: discount
        });
      }

      const annualPremium = monthlyPremium * 12;
      const totalPremiumCost = annualPremium * yearsOfInsurance;
      const excessAmount = insurance.excess_amount || 0;

      // Calculate total cost
      const totalCostWithInsurance = 
        totalWithInsuranceOutOfPocket + // Out-of-pocket with insurance
        totalPremiumCost +                // Insurance premium
        excessAmount;                     // Excess

      result.scenario2_withInsurance = {
        title: `Purchase Insurance + Private Hospital (${insurance.name})`,
        insuranceDetails: {
          name: insurance.name,
          provider: insurance.provider,
          basePremium: insurance.base_premium,
          monthlyPremium: monthlyPremium.toFixed(2),
          annualPremium: annualPremium.toFixed(2),
          yearsOfInsurance: yearsOfInsurance,
          discounts: discounts
        },
        breakdown: [
          {
            item: `Insurance Cost (${yearsOfInsurance} years)`,
            amount: totalPremiumCost,
            note: `Monthly premium $${monthlyPremium.toFixed(2)} × 12 × ${yearsOfInsurance} years`,
            detail: discounts.length > 0 
              ? `Original price $${insurance.base_premium.toFixed(2)}/mo, after discount $${monthlyPremium.toFixed(2)}/mo`
              : null
          },
          {
            item: 'Treatment Cost (Private Hospital)',
            amount: totalPrivateCost,
            note: `Total cost of ${medicalCosts.length} medical items`
          },
          {
            item: 'Medicare Rebate',
            amount: -totalMedicareRebate,
            note: 'Government medical rebate'
          },
          {
            item: 'Insurance Company Reimbursement',
            amount: -(totalPrivateCost - totalWithInsuranceOutOfPocket - excessAmount - totalMedicareRebate),
            note: 'Medical costs covered by insurance'
          },
          {
            item: 'Excess Out-of-Pocket',
            amount: excessAmount,
            note: 'One-time excess required by insurance company'
          },
          {
            item: 'Remaining Out-of-Pocket Medical Costs',
            amount: totalWithInsuranceOutOfPocket,
            note: 'Remaining portion to pay after insurance'
          }
        ],
        totalCost: totalCostWithInsurance,
        summary: `Total Cost: $${totalCostWithInsurance.toFixed(2)}`
      };

      // Comparison Analysis
      const publicCost = result.scenario1_noInsurance.public.totalOutOfPocket;
      const privateCost = result.scenario1_noInsurance.private.totalOutOfPocket;
      const withInsuranceCost = result.scenario2_withInsurance.totalCost;

      result.comparison = {
        summary: [
          {
            scenario: 'No Insurance + Public Hospital',
            totalCost: publicCost,
            ranking: publicCost < withInsuranceCost ? 1 : (publicCost < privateCost ? 2 : 3)
          },
          {
            scenario: 'No Insurance + Private Hospital',
            totalCost: privateCost,
            ranking: privateCost < publicCost ? 1 : (privateCost < withInsuranceCost ? 2 : 3)
          },
          {
            scenario: `With Insurance (${yearsOfInsurance} years) + Private Hospital`,
            totalCost: withInsuranceCost,
            ranking: withInsuranceCost < publicCost ? 1 : (withInsuranceCost < privateCost ? 2 : 3)
          }
        ].sort((a, b) => a.ranking - b.ranking),
        savings: {
          vsPrivateNoInsurance: privateCost - withInsuranceCost,
          vsPublic: withInsuranceCost - publicCost,
          savingsPercentage: ((privateCost - withInsuranceCost) / privateCost * 100).toFixed(1)
        },
        recommendation: generateRecommendation(publicCost, privateCost, withInsuranceCost, yearsOfInsurance)
      };
    }

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Multiple cost calculation error:', error);
    next(error);
  }
});

// Generate recommendation
function generateRecommendation(publicCost, privateCost, withInsuranceCost, years) {
  const savingsVsPrivate = privateCost - withInsuranceCost;
  const savingsPercentage = (savingsVsPrivate / privateCost * 100);

  if (withInsuranceCost < publicCost) {
    return {
      choice: 'Strongly Recommend Purchasing Insurance',
      reason: `Even though it costs $${(withInsuranceCost - publicCost).toFixed(2)} more than public hospital, you can enjoy high-quality private hospital services, very cost-effective!`,
      rating: '⭐⭐⭐⭐⭐',
      confidence: 'Very High'
    };
  } else if (savingsPercentage > 50) {
    return {
      choice: 'Strongly Recommend Purchasing Insurance',
      reason: `Compared to private hospital without insurance, save ${savingsPercentage.toFixed(1)}% ($${savingsVsPrivate.toFixed(2)}). Although more expensive than public hospital, you can enjoy better services.`,
      rating: '⭐⭐⭐⭐⭐',
      confidence: 'High'
    };
  } else if (savingsPercentage > 30) {
    return {
      choice: 'Recommend Purchasing Insurance',
      reason: `Save $${savingsVsPrivate.toFixed(2)} (${savingsPercentage.toFixed(1)}%). If you value medical service quality, it's worth purchasing.`,
      rating: '⭐⭐⭐⭐',
      confidence: 'Medium-High'
    };
  } else if (savingsVsPrivate > 0) {
    return {
      choice: 'Consider Purchasing Insurance',
      reason: 'Minor cost savings, mainly gain convenience of private hospital. If budget allows, you can purchase.',
      rating: '⭐⭐⭐',
      confidence: 'Medium'
    };
  } else {
    return {
      choice: 'Recommend Using Public Hospital',
      reason: `Public hospital costs $${publicCost.toFixed(2)}, fully or mostly covered by Medicare. Purchasing ${years} years of insurance total cost is higher, not cost-effective.`,
      rating: '⭐⭐',
      confidence: 'Low'
    };
  }
}

export default router;

