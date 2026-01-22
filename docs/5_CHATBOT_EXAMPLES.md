# 5. Chatbot Interaction Examples

## 📋 Overview

This system uses an intelligent conversational interface. When information is missing, it proactively asks the user instead of returning an error. This provides a more user-friendly and natural conversation flow.

---

## 💬 Conversation Examples

### Example 1: Handling Missing Age Information

#### ❌ Traditional Method (Direct Error)
```
User: "How much does an appendectomy cost?"
System: "Error: Missing required parameter userAge"
```

#### ✅ Chatbox Method (Friendly Inquiry)
```
User: "How much does an appendectomy cost?"

Agent: "Of course, let me check the cost for an appendectomy for you.
       
       To provide a more accurate cost estimate and insurance recommendation, could you please tell me your age? 😊"

User: "I'm 25."

Agent: [Calls calculate_medical_cost(conditionName="appendicitis", userAge=25)]

Agent: "Great! Based on your age of 25, here is the cost breakdown for an appendectomy:

       ✅ Public Hospital (Free)
       - Treatment Cost: $0 (Fully covered by Medicare)
       - Wait Time: Potential waiting period
       
       ❌ Private Hospital (No Insurance)
       - Treatment Cost: $8,500
       - Medicare Rebate: -$1,200
       - Your Out-of-Pocket: $7,300
       - Advantages: Fast treatment, choice of doctor
       
       ✅ Private Hospital + Student Insurance
       - Insurance Premium (1 year): $626
       - Out-of-Pocket for Treatment: $1,000
       - Total Expense: $1,626
       - Savings: $5,674 (78%)
       
       💡 Recommendation: For acute appendicitis, public hospitals will provide emergency treatment for free.
               If you want to choose your doctor or have a faster recovery, it's recommended to use a private hospital after purchasing insurance."
```

---

### Example 2: Multi-Turn Information Gathering

```
User: "I want to know how much it costs to have a baby."

Agent: "Of course, let me calculate the costs of childbirth for you.
       
       To give you an accurate estimate, I need to know:
       1. How old are you?
       2. Have you already purchased health insurance?
       3. Are you planning for a natural birth or a C-section? (If you're not sure, I can calculate both.)"

User: "I'm 28, I don't have insurance yet, and I'll probably have a C-section."

Agent: [Calls calculate_medical_cost(conditionName="C-section", userAge=28)]

Agent: "Okay! Here is the C-section cost analysis for a 28-year-old expecting mother:
       
       🏥 Public Hospital (Free)
       - Completely free, covered by Medicare
       - Disadvantages: No choice of doctor, may be in a shared room
       
       💰 Private Hospital (No Insurance)
       - Total Cost: $18,000
       - Medicare Rebate: -$3,000  
       - Your Out-of-Pocket: $15,000
       - Advantages: Choice of doctor, private room, partner can stay
       
       Would you like to know about the costs with insurance? I can recommend a suitable maternity insurance plan for you."

User: "Yes, my budget is under $150 per month."

Agent: [Calls search_insurance(needMaternity=true, maxBudget=150, age=28)]
       [Finds Medibank Maternity Insurance, ID=5]
       [Calls calculate_medical_cost(conditionName="C-section", userAge=28, insuranceProductId=5, yearsOfInsurance=2)]

Agent: "I found the Medibank Family Plus plan for you, which includes maternity coverage.
       
       💳 Insurance Cost (2 years)
       - Monthly Premium: $145/month
       - 2-Year Total Cost: $3,480
       
       🏥 Costs with Insurance
       - C-section Treatment: $18,000
       - Medicare Rebate: -$3,000
       - Insurance Payout: -$13,000
       - Your Out-of-Pocket: $1,500
       - Excess: $750
       
       📊 Grand Total: $5,730 (Insurance $3,480 + Medical $2,250)
       
       💰 Savings Analysis:
       - Compared to private hospital with no insurance, you save $9,270 (62%)
       - Also includes prenatal and postnatal care.
       
       💡 Highly Recommended! The two-year insurance cost is $3,480, but you save $9,270 on a single C-section.
          Plus, the insurance covers other expenses like prenatal check-ups."
```

---

## 🎯 Key Features

### 1. **Proactively Asks for Missing Information**
- ✅ Missing age → Asks for age
- ✅ Missing insurance choice → Asks or provides recommendations
- ✅ Unclear medical procedure → Provides common options

### 2. **Leverages Conversation History**
- ✅ Remembers the user's age and student status
- ✅ Remembers previously recommended products
- ✅ Understands pronouns like "the first one" or "that one"

### 3. **Presents Information Step-by-Step**
- ✅ Shows basic costs first
- ✅ Asks if the user wants to compare insurance plans
- ✅ Provides deeper analysis based on user interest

### 4. **Intelligent Fallback**
- ✅ Not found in database → Web search
- ✅ Web search fails → Provides alternative suggestions
- ✅ Age doesn't match → Recommends other products

---

## 🔄 Interaction Flowcharts

### Cost Inquiry Flow

```mermaid
graph TD
    A[User asks question] --> B{Check for necessary info};
    B -- Info available --> C[Call tool to query];
    C --> D{Database lookup};
    D -- Found --> E[Return detailed costs];
    D -- Not Found --> F[Web search];
    F -- Success --> G[Return search results];
    F -- Failure --> H[Provide suggested options];
    B -- Info missing --> I[Ask user friendly question];
    I --> J[Wait for user reply];
    J --> B;
```

### Insurance Recommendation Flow

```mermaid
graph TD
    A[User asks for insurance] --> B[Gather requirements];
    B --> C{Age?};
    B --> D{Status?};
    B --> E{Budget?};
    B --> F{Needs?};
    F --> G[Search for matching products];
    G --> H[Calculate personalized premium];
    H --> I[Show cost comparison];
    I --> J{Ask for more info?};
    J -- Compare --> K[compare_products];
    J -- Cost details --> L[calculate_medical_cost];
    J -- Purchase --> M[Provide purchase guidance];
```

---

## 💡 Agent's Smart Behaviors

### Scene A: Progressive Information Gathering

```
User: "I want to buy insurance."

Agent: "Great! To recommend the most suitable insurance for you, let me get to know you a bit better:
       1. How old are you?
       2. Are you a student, working professional, or something else?"

User: "I'm a 25-year-old student."

Agent: "Got it! 25-year-old students can enjoy student discounts. Now, could you tell me:
       1. What is your approximate monthly budget?
       2. What kind of coverage are you mainly looking for?
          - Hospital/Surgery
          - Dental
          - Optical
          - Physiotherapy
          - Or comprehensive coverage?"

User: "Around $100, mainly for hospital and dental."

Agent: [Calls search_insurance(age=25, isStudent=true, maxBudget=100, needHospital=true, needDental=true)]
       [Finds products and presents recommendations]
```

---

## 🎨 User Experience Design Principles

### ✅ DO

1. **Friendly Inquiry**
2. **Provide Options**
3. **Explain the 'Why'**

### ❌ DON'T

1. **Direct Errors**
2. **Requesting All Information at Once**
3. **Giving Up the Query**

---

## 🔧 Technical Implementation

- **Agent Prompt**: Emphasizes proactive inquiry, using history, step-by-step presentation, and intelligent fallback.
- **Tool Improvements**: Handle 'not found' cases at the tool layer, triggering a web search or providing suggestions.

---

## 🚀 Suggestions for Next Steps

- **Intelligent Intent Recognition**: Recognize if the user wants to query costs, buy insurance, or compare products.
- **Pre-fill Common Information**: Pre-fill information based on user status (e.g., student).
- **More Process Feedback**: Display "Searching for you..." or similar messages during queries.
