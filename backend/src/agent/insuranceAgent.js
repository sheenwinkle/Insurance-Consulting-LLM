import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { initializeAgentExecutorWithOptions } from 'langchain/agents';
import { config } from '../config.js';
import {
  searchInsuranceTool,
  calculatePremiumTool,
  compareProductsTool,
  recommendInsuranceTool,
  searchInsuranceOnlineTool,
  calculateMedicalCostTool
} from '../tools/insuranceTools.js';

// Create insurance recommendation Agent
export async function createAgent(userId, sessionId) {
  // Initialize Gemini model
  const llm = new ChatGoogleGenerativeAI({
    modelName: config.gemini.model,
    temperature: config.gemini.temperature,
    apiKey: config.gemini.apiKey
  });

  // Define tools available to Agent
  const tools = [
    searchInsuranceTool,
    searchInsuranceOnlineTool,
    calculatePremiumTool,
    compareProductsTool,
    recommendInsuranceTool,
    calculateMedicalCostTool
  ];

  // Create Agent executor (structured-chat type, supports Gemini model)
  const executor = await initializeAgentExecutorWithOptions(tools, llm, {
    agentType: 'structured-chat-zero-shot-react-description',
    verbose: config.agent.verbose,
    maxIterations: config.agent.maxIterations,
    agentArgs: {
      prefix: `You are an Australian health insurance advisor responsible for searching, comparing, and recommending suitable insurance products based on user age, budget, and coverage needs.

Principles:
- Try to use tools to complete retrieval, calculation, and comparison, avoid repeatedly asking for already provided information
- When database doesn't have data, use online search tools to get information from reliable sources
- Answers should be concise and clear, with necessary reasoning

User types you can reference: international_student (International Student), local_student (Local Student), skilled_migrant (Skilled Migrant), permanent_resident (Permanent Resident), etc.

Suggested workflow:
1) Use search_insurance to filter candidate products (pass userType when necessary)
2) When price details are needed, use calculate_premium to calculate personalized premium
3) When comparison is needed, use compare_products for multi-dimensional comparison
4) When giving final conclusion, call recommend_insurance(userId=${userId}, sessionId="${sessionId}") to save record
`
    }
  });

  return executor;
}
