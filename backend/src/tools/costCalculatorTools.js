import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';
import db from '../db/database.js';
import { config } from '../config.js';

/**
 * Search insurance products based on user description
 * Matches insurance from database based on type, provider, or requirements
 */
function searchInsuranceByDescription(description, userAge = null) {
  if (!description || description.trim() === '') {
    return null;
  }

  const desc = description.toLowerCase().trim();

  // Extract keywords
  const keywords = desc.split(/\s+/);
  
  // Common insurance provider names
  const providers = ['bupa', 'medibank', 'hcf', 'nib', 'ahm', 'allianz', 'australian unity'];
  const matchedProvider = providers.find(p => keywords.includes(p));

  // Extract insurance type hints
  const typeHints = {
    hospital: ['hospital', 'hospital cover', 'hospital insurance'],
    extras: ['extras', 'extras cover', 'dental', 'optical', 'physio'],
    combined: ['combined', 'full cover', 'complete']
  };

  let matchedType = null;
  for (const [type, hints] of Object.entries(typeHints)) {
    if (hints.some(hint => desc.includes(hint))) {
      matchedType = type;
      break;
    }
  }

  // Build query
  let query = 'SELECT * FROM insurance_products WHERE 1=1';
  const params = [];

  // Match by provider if specified
  if (matchedProvider) {
    query += ' AND LOWER(provider) = ?';
    params.push(matchedProvider);
  }

  // Match by type if specified
  if (matchedType) {
    query += ' AND type = ?';
    params.push(matchedType.charAt(0).toUpperCase() + matchedType.slice(1));
  }

  // Also try fuzzy matching on name and provider
  if (!matchedProvider && !matchedType) {
    query += ' AND (LOWER(name) LIKE ? OR LOWER(provider) LIKE ? OR LOWER(description) LIKE ?)';
    const searchTerm = `%${desc}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  // Filter by age if provided
  if (userAge !== null) {
    query += ' AND (min_age IS NULL OR min_age <= ?) AND (max_age IS NULL OR max_age >= ?)';
    params.push(userAge, userAge);
  }

  query += ' ORDER BY base_premium ASC LIMIT 1';

  const product = db.prepare(query).get(...params);
  return product;
}

/**
 * Tool: Calculate medical costs (with vs without insurance comparison)
 * Specifically for cost calculation Agent
 */
export const calculateMedicalCostTool = new DynamicStructuredTool({
  name: 'calculate_medical_cost',
  description: `Calculate detailed cost breakdown and comparison for specific medical procedures.
  Shows three scenarios: public hospital, private hospital, and with insurance.
  
  Use cases:
  - User asks "How much does XX surgery cost?"
  - User asks "How much can I save with insurance?"
  - User wants detailed cost breakdown
  - Need to compare costs with vs without insurance
  
  Important notes:
  - conditionName supports fuzzy search, e.g., "appendix" matches "Appendectomy"
  - If database doesn't have data, tool auto-searches online
  - insuranceDescription: Describe the insurance you want (e.g., "hospital cover", "Bupa", "cheap insurance"). The system will automatically match from database.
  - insuranceProductId: If you already know the specific insurance ID, use this instead of insuranceDescription.
  - Without insurance info, only shows public vs private hospital comparison
  - Returns detailed breakdown and comparative analysis`,
  
  schema: z.object({
    conditionName: z.string().describe('Disease or treatment name, e.g., "appendectomy", "childbirth", "cataract surgery", "tooth extraction". Supports fuzzy matching.'),
    userAge: z.number().describe('User age, required for calculating insurance discounts'),
    insuranceDescription: z.string().optional().describe('Description of insurance type you want (e.g., "hospital cover", "Bupa insurance", "cheap insurance with dental"). System will automatically search and match from database. Use this instead of insuranceProductId when user describes insurance needs.'),
    insuranceProductId: z.number().optional().describe('Insurance product ID (if you already have a specific ID). Prefer using insuranceDescription if user describes their needs.'),
    isStudent: z.boolean().optional().describe('Whether user is a student, affects insurance discount calculation'),
    isFamily: z.boolean().optional().describe('Whether family plan, affects insurance discount calculation'),
    yearsOfInsurance: z.number().optional().describe('Years of insurance coverage, default 1 year. Used to calculate multi-year insurance total cost.')
  }),
  
  func: async ({ conditionName, userAge, insuranceDescription, insuranceProductId, isStudent, isFamily, yearsOfInsurance = 1 }) => {
    try {
      // Validate age
      if (userAge < 0 || userAge > 120) {
        return JSON.stringify({
          error: 'Age must be between 0-120',
          suggestion: 'Please provide your actual age'
        }, null, 2);
      }

      // Validate insurance years
      if (yearsOfInsurance < 1 || yearsOfInsurance > 50) {
        return JSON.stringify({
          error: 'Years of insurance must be between 1-50',
          suggestion: 'Typically calculate 1-5 years of insurance cost'
        }, null, 2);
      }

      // Search medical cost records
      const medicalCost = db.prepare(`
        SELECT * FROM medical_costs 
        WHERE condition_name LIKE ? 
        ORDER BY id ASC 
        LIMIT 1
      `).get(`%${conditionName}%`);

      // If not found in database, try online search
      if (!medicalCost) {
        try {
          console.log(`Database doesn't have "${conditionName}", trying online search...`);
          
          // Use Gemini API to search for medical cost information
          const { ChatGoogleGenerativeAI } = await import('@langchain/google-genai');
          const llm = new ChatGoogleGenerativeAI({
            modelName: config.gemini.model,
            temperature: 0.3,
            apiKey: config.gemini.apiKey
          });

          const searchPrompt = `Search for medical cost information for "${conditionName}" in Australia.

Please provide the following information:
1. Public hospital cost (usually $0, covered by Medicare)
2. Private hospital cost (AUD, 2024-2025 market price)
3. Medicare rebate amount
4. Typical out-of-pocket with insurance
5. Average length of hospital stay (if applicable)

Please list in clear format and indicate if it's a common medical procedure. If it's elective/cosmetic, please specify.`;

          const response = await llm.invoke(searchPrompt);
          
          return JSON.stringify({
            found: true,
            source: 'online_search',
            conditionName: conditionName,
            searchResult: response.content,
            warning: '⚠️ The following data is from online search, for reference only.',
            disclaimer: 'Actual costs may vary by hospital, doctor, and specific circumstances. Please consult medical facilities for accurate quotes.',
            suggestion: 'For precise cost calculation, please provide specific hospital quotes and I can help analyze them.'
          }, null, 2);

        } catch (searchError) {
          console.error('Online search for medical costs failed:', searchError);
          
          // Return friendly suggestions
          return JSON.stringify({
            found: false,
            conditionName: conditionName,
            message: `Sorry, I couldn't find detailed cost data for "${conditionName}" in either the database or online.`,
            suggestion: 'Please try providing a more specific medical procedure name',
            availableInDatabase: [
              '💉 Surgery: Appendectomy, Hernia Repair, Gallbladder Removal, Hemorrhoid Surgery',
              '🤰 Maternity: Normal Childbirth, Caesarean Section, Prenatal Care, IVF',
              '🦴 Orthopedics: Hip Replacement, Knee Arthroscopy',
              '❤️ Cardiology: Coronary Angioplasty, Pacemaker, Cardiac Stress Test',
              '🎗️ Oncology: Chemotherapy, Radiation Therapy, Breast Cancer Surgery',
              '🦷 Dental: Tooth Extraction, Root Canal, Crown, Dental Implant, Orthodontics',
              '👁️ Ophthalmology: Cataract Surgery, Glaucoma Surgery, LASIK',
              '🧠 Neurology: Spinal Surgery, Brain MRI',
              '🧘 Mental Health: Psychiatrist, Psychology Session',
              '👶 Pediatrics: Vaccination, Pediatric Surgery',
              '🩺 Others: Endoscopy, Colonoscopy, Skin Cancer Removal, etc.'
            ],
            nextStep: 'You can choose from the list above, or tell me what specific treatment you need.'
          }, null, 2);
        }
      }

      // Get cost data from database
      const publicCost = medicalCost.public_hospital_cost || 0;
      const privateCost = medicalCost.private_hospital_cost || 0;
      const medicareRebate = medicalCost.medicare_rebate || 0;
      const withInsuranceOutOfPocket = medicalCost.out_of_pocket_with_insurance || 0;

      let result = {
        found: true,
        source: 'database',
        medicalItem: {
          name: medicalCost.condition_name,
          category: medicalCost.condition_category,
          treatmentType: medicalCost.treatment_type,
          description: medicalCost.description,
          averageStay: `${medicalCost.average_length_of_stay} days`,
          notes: medicalCost.notes
        },
        scenario1_publicHospital: {
          title: '✅ Scenario 1: Public Hospital (No Additional Insurance Needed)',
          costBreakdown: [
            { 
              item: 'Treatment Cost (Public Hospital)', 
              amount: `$${publicCost.toFixed(2)}`, 
              note: publicCost === 0 ? '✨ Fully covered by Medicare, completely free' : 'Public hospital cost' 
            },
            { 
              item: 'Medicare Rebate', 
              amount: medicareRebate > 0 ? `-$${medicareRebate.toFixed(2)}` : '$0', 
              note: medicareRebate > 0 ? 'Government medical subsidy' : 'Not applicable' 
            }
          ],
          totalCost: `$${(publicCost - medicareRebate).toFixed(2)}`,
          finalAmount: publicCost - medicareRebate,
          pros: ['✓ Free or low cost', '✓ Medicare coverage', '✓ No additional insurance needed'],
          cons: ['✗ Longer waiting time', '✗ Cannot choose doctor', '✗ May be shared room']
        },
        scenario2_privateNoInsurance: {
          title: '❌ Scenario 2: Private Hospital (No Insurance)',
          costBreakdown: [
            { 
              item: 'Treatment Cost (Private Hospital)', 
              amount: `$${privateCost.toFixed(2)}`, 
              note: 'Private hospital total cost' 
            },
            { 
              item: 'Medicare Rebate', 
              amount: medicareRebate > 0 ? `-$${medicareRebate.toFixed(2)}` : '$0', 
              note: medicareRebate > 0 ? 'Government partial rebate' : 'Not applicable' 
            }
          ],
          totalCost: `$${(privateCost - medicareRebate).toFixed(2)}`,
          finalAmount: privateCost - medicareRebate,
          pros: ['✓ Choose your doctor', '✓ Private room', '✓ Fast appointment', '✓ Better service and facilities'],
          cons: [`✗ High cost: $${(privateCost - medicareRebate).toFixed(2)}`]
        }
      };

      // Determine which insurance to use
      let insurance = null;
      
      // Priority 1: If insuranceProductId is provided, use it directly
      if (insuranceProductId) {
        insurance = db.prepare('SELECT * FROM insurance_products WHERE id = ?').get(insuranceProductId);
        if (!insurance) {
          result.insuranceNote = `⚠️ Insurance product with ID ${insuranceProductId} not found. Only showing public vs private hospital comparison.`;
          return JSON.stringify(result, null, 2);
        }
      }
      // Priority 2: If insuranceDescription is provided, search and match from database
      else if (insuranceDescription && insuranceDescription.trim() !== '') {
        insurance = searchInsuranceByDescription(insuranceDescription, userAge);
        
        if (!insurance) {
          result.insuranceNote = `⚠️ Could not find a matching insurance product for "${insuranceDescription}" in our database. Only showing public vs private hospital comparison.`;
          result.suggestion = 'You can try describing insurance needs more specifically, such as "hospital cover", "Bupa insurance", or "cheap insurance with dental coverage".';
          return JSON.stringify(result, null, 2);
        }
        
        // Add note about which insurance was matched
        result.matchedInsurance = {
          message: `✅ Matched insurance: ${insurance.name} by ${insurance.provider}`,
          description: insuranceDescription
        };
      }

      // If insurance product ID or description provided, calculate with insurance scenario
      if (insurance) {

        // Check age restrictions
        if (insurance.min_age && userAge < insurance.min_age) {
          result.insuranceNote = `⚠️ ${insurance.name} requires minimum age of ${insurance.min_age}, you are ${userAge} years old. Only showing public vs private hospital comparison.`;
          return JSON.stringify(result, null, 2);
        }

        if (insurance.max_age && userAge > insurance.max_age) {
          result.insuranceNote = `⚠️ ${insurance.name} requires maximum age of ${insurance.max_age}, you are ${userAge} years old. Only showing public vs private hospital comparison.`;
          return JSON.stringify(result, null, 2);
        }

        // Calculate insurance costs
        let monthlyPremium = insurance.base_premium;
        let discountInfo = [];
        let totalDiscount = 0;

        if (isStudent && insurance.student_discount > 0) {
          const discount = monthlyPremium * insurance.student_discount;
          totalDiscount += discount;
          monthlyPremium -= discount;
          discountInfo.push(`Student discount ${(insurance.student_discount * 100).toFixed(0)}%: -$${discount.toFixed(2)}`);
        }

        if (isFamily && insurance.family_discount > 0) {
          const discount = monthlyPremium * insurance.family_discount;
          totalDiscount += discount;
          monthlyPremium -= discount;
          discountInfo.push(`Family discount ${(insurance.family_discount * 100).toFixed(0)}%: -$${discount.toFixed(2)}`);
        }

        const annualPremium = monthlyPremium * 12;
        const totalPremiumCost = annualPremium * yearsOfInsurance;
        const excessAmount = insurance.excess_amount || 0;

        // Calculate insurance reimbursement amount
        const insurancePayment = Math.max(0, privateCost - withInsuranceOutOfPocket - excessAmount - medicareRebate);
        const totalWithInsurance = totalPremiumCost + withInsuranceOutOfPocket + excessAmount;

        result.scenario3_withInsurance = {
          title: `✅ Scenario 3: Private Hospital + Insurance (${insurance.name})`,
          insuranceDetails: {
            productName: insurance.name,
            provider: insurance.provider,
            type: insurance.type,
            basePremium: `$${insurance.base_premium.toFixed(2)}/month`,
            discountsApplied: discountInfo,
            monthlyPremium: `$${monthlyPremium.toFixed(2)}/month`,
            annualPremium: `$${annualPremium.toFixed(2)}/year`,
            yearsCalculated: yearsOfInsurance,
            totalSavings: totalDiscount > 0 ? `$${(totalDiscount * 12 * yearsOfInsurance).toFixed(2)}` : '$0'
          },
          costBreakdown: [
            { 
              item: `💳 Insurance Premium (${yearsOfInsurance} year${yearsOfInsurance > 1 ? 's' : ''})`, 
              amount: `$${totalPremiumCost.toFixed(2)}`, 
              note: `$${monthlyPremium.toFixed(2)}/month × 12 × ${yearsOfInsurance} year${yearsOfInsurance > 1 ? 's' : ''}${discountInfo.length > 0 ? ' (discounts applied)' : ''}` 
            },
            { 
              item: '🏥 Treatment Cost (Private Hospital)', 
              amount: `$${privateCost.toFixed(2)}`, 
              note: 'Private hospital total cost' 
            },
            { 
              item: '🎁 Medicare Rebate', 
              amount: `-$${medicareRebate.toFixed(2)}`, 
              note: 'Government medical subsidy' 
            },
            { 
              item: '🛡️ Insurance Payment', 
              amount: `-$${insurancePayment.toFixed(2)}`, 
              note: 'Amount covered by insurance' 
            },
            { 
              item: '💰 Excess (Deductible)', 
              amount: `$${excessAmount.toFixed(2)}`, 
              note: 'One-time excess required by insurance policy' 
            },
            { 
              item: '📝 Remaining Out-of-Pocket', 
              amount: `$${withInsuranceOutOfPocket.toFixed(2)}`, 
              note: 'Amount still payable after insurance coverage' 
            }
          ],
          totalCost: `$${totalWithInsurance.toFixed(2)}`,
          finalAmount: totalWithInsurance,
          pros: ['✓ All private hospital benefits', '✓ Significantly reduced medical costs', '✓ Peace of mind', '✓ Reusable insurance coverage'],
          cons: [`✗ Need to pay ${yearsOfInsurance} year${yearsOfInsurance > 1 ? 's' : ''} insurance premium $${totalPremiumCost.toFixed(2)}`]
        };

        // Comparative analysis
        const publicTotal = publicCost - medicareRebate;
        const privateTotal = privateCost - medicareRebate;
        const withInsuranceTotal = totalWithInsurance;

        const savingsVsPrivate = privateTotal - withInsuranceTotal;
        const savingsPercentage = privateTotal > 0 ? (savingsVsPrivate / privateTotal * 100) : 0;

        result.comparison = {
          title: '📊 Cost Comparison of Three Scenarios',
          scenarios: [
            { 
              scenario: '🏥 Public Hospital (No Insurance)', 
              cost: `$${publicTotal.toFixed(2)}`,
              amount: publicTotal
            },
            { 
              scenario: '💰 Private Hospital (No Insurance)', 
              cost: `$${privateTotal.toFixed(2)}`,
              amount: privateTotal
            },
            { 
              scenario: `💼 Private Hospital + ${yearsOfInsurance} year${yearsOfInsurance > 1 ? 's' : ''} insurance`, 
              cost: `$${withInsuranceTotal.toFixed(2)}`,
              amount: withInsuranceTotal
            }
          ].sort((a, b) => a.amount - b.amount).map((s, index) => ({
            ...s,
            ranking: index === 0 ? '🥇 Cheapest' : index === 1 ? '🥈 Medium' : '🥉 Most Expensive'
          })),
          savings: {
            vsPrivateNoInsurance: `$${savingsVsPrivate.toFixed(2)}`,
            savingsPercentage: `${savingsPercentage.toFixed(1)}%`,
            additionalCostVsPublic: withInsuranceTotal > publicTotal 
              ? `$${(withInsuranceTotal - publicTotal).toFixed(2)} more than public hospital`
              : `$${(publicTotal - withInsuranceTotal).toFixed(2)} cheaper than public hospital`
          },
          recommendation: generateRecommendation(publicTotal, privateTotal, withInsuranceTotal, yearsOfInsurance, annualPremium, savingsVsPrivate)
        };
      } else {
        // No insurance comparison, provide basic advice
        result.suggestion = {
          message: 'Above is the cost comparison between public and private hospitals.',
          nextStep: 'If you want to know the cost with insurance, please describe what type of insurance you want (e.g., "hospital cover", "Bupa insurance", "cheap insurance with dental"), and I will search and match it from our database for cost calculation.'
        };
      }

      return JSON.stringify(result, null, 2);

    } catch (error) {
      console.error('Cost calculation tool error:', error);
      return JSON.stringify({ 
        error: 'Error occurred during calculation',
        message: error.message,
        suggestion: 'Please check if the provided parameters are correct, or try again later.'
      }, null, 2);
    }
  }
});

/**
 * Generate recommendation advice
 */
function generateRecommendation(publicCost, privateCost, withInsuranceCost, years, annualPremium, savings) {
  const savingsVsAnnualPremium = savings / annualPremium;
  const savingsPercentage = privateCost > 0 ? (savings / privateCost * 100) : 0;

  if (withInsuranceCost < publicCost) {
    return {
      rating: '⭐⭐⭐⭐⭐',
      choice: 'Strongly Recommended to Buy Insurance',
      reason: `With insurance, total cost $${withInsuranceCost.toFixed(2)} is even cheaper than public hospital! Save money AND enjoy premium private hospital services.`,
      valueAnalysis: `One treatment saves $${savings.toFixed(2)}, equivalent to ${savingsVsAnnualPremium.toFixed(1)} years of premiums.`
    };
  } else if (savingsPercentage > 60) {
    return {
      rating: '⭐⭐⭐⭐⭐',
      choice: 'Strongly Recommended to Buy Insurance',
      reason: `Compared to private hospital without insurance, save ${savingsPercentage.toFixed(1)}% ($${savings.toFixed(2)}). Although more expensive than public hospital, you get all private hospital advantages.`,
      valueAnalysis: `Savings from one treatment cover ${savingsVsAnnualPremium.toFixed(1)} years of premiums!`
    };
  } else if (savingsPercentage > 40) {
    return {
      rating: '⭐⭐⭐⭐',
      choice: 'Recommended to Buy Insurance',
      reason: `Save $${savings.toFixed(2)} (${savingsPercentage.toFixed(1)}%). Worth buying if you value medical service quality and convenience.`,
      valueAnalysis: `Much cheaper than private hospital without insurance, ${years} year${years > 1 ? 's' : ''} premium is reasonable.`
    };
  } else if (savingsPercentage > 20) {
    return {
      rating: '⭐⭐⭐',
      choice: 'Consider Buying Insurance',
      reason: `Save ${savingsPercentage.toFixed(1)}%, mainly for convenience of private hospital access. Can buy if budget allows.`,
      valueAnalysis: 'If you may need multiple medical services in the future, insurance becomes more cost-effective.'
    };
  } else if (savings > 0) {
    return {
      rating: '⭐⭐',
      choice: 'Depends on Budget',
      reason: `Minor savings. If budget is limited, using public hospital ($${publicCost.toFixed(2)}) is more economical.`,
      valueAnalysis: 'Buying insurance is mainly for convenience and service quality, not cost savings.'
    };
  } else {
    return {
      rating: '⭐',
      choice: 'Recommended to Use Public Hospital',
      reason: `Public hospital cost $${publicCost.toFixed(2)}, covered by Medicare. Buying ${years} year${years > 1 ? 's' : ''} of insurance actually costs more, not cost-effective.`,
      valueAnalysis: 'Unless you specifically need private hospital services, public hospital is the most economical choice.'
    };
  }
}

