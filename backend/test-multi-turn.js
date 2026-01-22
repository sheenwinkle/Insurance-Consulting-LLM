// Test multi-turn conversation functionality
import { createAgent } from './src/agent/insuranceAgent.js';
import db, { initDatabase } from './src/db/database.js';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

dotenv.config();

// Initialize database
await initDatabase();

// Use existing demo user
const demoUser = db.prepare('SELECT id FROM users WHERE username = ?').get('demo');
if (!demoUser) {
  console.error('❌ Demo user does not exist, please run npm run seed first');
  process.exit(1);
}
const testUserId = demoUser.id;
const sessionId = uuidv4();

console.log('🧪 Multi-turn conversation test started...\n');
console.log('═'.repeat(80));
console.log(`📝 Session ID: ${sessionId}`);
console.log(`👤 User ID: ${testUserId}`);
console.log('═'.repeat(80));
console.log();

// Test scenario: user interacts 3 times in a row
const conversations = [
  {
    turn: 1,
    userMessage: 'Recommend insurance suitable for students',
    expectedBehavior: 'Should search from database, return products like HCF Student Health Cover'
  },
  {
    turn: 2,
    userMessage: 'How much would I pay for the first insurance at 22 years old?',
    expectedBehavior: 'Should remember HCF product mentioned in turn 1, calculate premium for 22-year-old student'
  },
  {
    turn: 3,
    userMessage: 'Please check Allianz OSHC insurance for me',
    expectedBehavior: 'Should trigger web search, because Allianz OSHC is not in database'
  }
];

// Store results for each conversation turn
const results = [];

// Execute multi-turn conversation
for (const conv of conversations) {
  console.log('\n' + '─'.repeat(80));
  console.log(`\n🗣️  Turn ${conv.turn} Conversation`);
  console.log('─'.repeat(80));
  console.log(`\n👤 User: ${conv.userMessage}`);
  console.log(`📋 Expected: ${conv.expectedBehavior}`);
  console.log();

  try {
    // Save user message to database
    db.prepare(`
      INSERT OR REPLACE INTO conversations (user_id, session_id, role, content, created_at)
      VALUES (?, ?, ?, ?, datetime('now'))
    `).run(testUserId, sessionId, 'user', conv.userMessage);

    // Get conversation history (last 10 messages)
    const history = db.prepare(`
      SELECT role, content, created_at
      FROM conversations
      WHERE user_id = ? AND session_id = ?
      ORDER BY created_at ASC
      LIMIT 10
    `).all(testUserId, sessionId);

    console.log(`📚 Current conversation history: ${history.length} messages`);
    if (history.length > 1) {
      console.log('   Recent conversations:');
      history.slice(-3).forEach((h, i) => {
        const preview = h.content.substring(0, 50) + (h.content.length > 50 ? '...' : '');
        console.log(`   ${i + 1}. [${h.role}] ${preview}`);
      });
    }
    console.log();

    // Create Agent and process message
    console.log('🤖 Agent is thinking...\n');
    const startTime = Date.now();
    const agent = await createAgent();

    // Build input with history (include history as context in input)
    let inputWithHistory = conv.userMessage;
    if (history.length > 1) {
      // Include recent conversation history (up to 3 turns)
      const recentHistory = history.slice(Math.max(0, history.length - 7), -1);
      const historyText = recentHistory.map(h =>
        `${h.role === 'user' ? 'User' : 'AI Assistant'}: ${h.content}`
      ).join('\n\n');
      inputWithHistory = `【Previous Conversation History】:\n${historyText}\n\n【Current Question】:\n${conv.userMessage}`;
    }

    const response = await agent.invoke({
      input: inputWithHistory
    });

    const responseTime = Date.now() - startTime;

    // Save AI response to database
    db.prepare(`
      INSERT INTO conversations (user_id, session_id, role, content, created_at)
      VALUES (?, ?, ?, ?, datetime('now'))
    `).run(testUserId, sessionId, 'assistant', response.output);

    console.log(`🤖 Agent (Response time: ${responseTime}ms):\n`);
    console.log(response.output);
    console.log();

    // Record result
    results.push({
      turn: conv.turn,
      userMessage: conv.userMessage,
      agentResponse: response.output,
      responseTime,
      success: true
    });

    // Wait a bit to avoid requests being too fast
    await new Promise(resolve => setTimeout(resolve, 1000));

  } catch (error) {
    console.error(`❌ Turn ${conv.turn} conversation failed:`, error.message);
    results.push({
      turn: conv.turn,
      userMessage: conv.userMessage,
      error: error.message,
      success: false
    });
  }
}

// Test completed, generate report
console.log('\n\n' + '═'.repeat(80));
console.log('📊 Test Report');
console.log('═'.repeat(80));
console.log();

// Check conversation history
const totalMessages = db.prepare(`
  SELECT COUNT(*) as count
  FROM conversations
  WHERE user_id = ? AND session_id = ?
`).get(testUserId, sessionId);

console.log(`✅ Total messages: ${totalMessages.count}`);
console.log(`   Expected: 6 messages (3 turns × 2 messages)`);
console.log(`   Status: ${totalMessages.count === 6 ? '✅ Correct' : '❌ Incorrect'}`);
console.log();

// Display all conversations
console.log('📜 Complete Conversation History:\n');
const allMessages = db.prepare(`
  SELECT role, content, created_at
  FROM conversations
  WHERE user_id = ? AND session_id = ?
  ORDER BY created_at ASC
`).all(testUserId, sessionId);

allMessages.forEach((msg, index) => {
  const roleIcon = msg.role === 'user' ? '👤' : '🤖';
  const preview = msg.content.substring(0, 100) + (msg.content.length > 100 ? '...' : '');
  console.log(`${index + 1}. ${roleIcon} [${msg.role}] (${msg.created_at})`);
  console.log(`   ${preview}`);
  console.log();
});

// Performance statistics
console.log('⚡ Performance Statistics:\n');
const successfulTurns = results.filter(r => r.success);
if (successfulTurns.length > 0) {
  const avgTime = successfulTurns.reduce((sum, r) => sum + r.responseTime, 0) / successfulTurns.length;
  const maxTime = Math.max(...successfulTurns.map(r => r.responseTime));
  const minTime = Math.min(...successfulTurns.map(r => r.responseTime));

  console.log(`   Average response time: ${avgTime.toFixed(0)}ms`);
  console.log(`   Fastest response: ${minTime}ms`);
  console.log(`   Slowest response: ${maxTime}ms`);
}
console.log();

// Context memory test
console.log('🧠 Context Memory Capability Test:\n');
if (results.length >= 2 && results[1].success) {
  const secondTurn = results[1].agentResponse;
  const mentions = {
    hcf: secondTurn.toLowerCase().includes('hcf'),
    student: secondTurn.toLowerCase().includes('student'),
    age22: secondTurn.includes('22'),
    price: secondTurn.includes('$') || secondTurn.includes('premium') || secondTurn.includes('price')
  };

  console.log('   Turn 2 response analysis:');
  console.log(`   ${mentions.hcf ? '✅' : '❌'} Mentioned HCF (remembered product recommended in turn 1)`);
  console.log(`   ${mentions.student ? '✅' : '❌'} Mentioned student-related content`);
  console.log(`   ${mentions.age22 ? '✅' : '❌'} Used user-provided age (22 years old)`);
  console.log(`   ${mentions.price ? '✅' : '❌'} Provided price information`);

  const contextScore = Object.values(mentions).filter(v => v).length;
  console.log(`\n   Context memory score: ${contextScore}/4`);
  console.log(`   Rating: ${contextScore >= 3 ? '✅ Excellent' : contextScore >= 2 ? '⚠️ Average' : '❌ Needs improvement'}`);
}
console.log();

// Web search test
console.log('🌐 Web Search Capability Test:\n');
if (results.length >= 3 && results[2].success) {
  const thirdTurn = results[2].agentResponse;
  const searchIndicators = {
    allianz: thirdTurn.toLowerCase().includes('allianz'),
    oshc: thirdTurn.toUpperCase().includes('OSHC'),
    webInfo: thirdTurn.includes('web') || thirdTurn.includes('online') || thirdTurn.includes('search'),
    details: thirdTurn.length > 200 // Web search usually returns more detailed information
  };

  console.log('   Turn 3 response analysis:');
  console.log(`   ${searchIndicators.allianz ? '✅' : '❌'} Mentioned Allianz`);
  console.log(`   ${searchIndicators.oshc ? '✅' : '❌'} Mentioned OSHC`);
  console.log(`   ${searchIndicators.webInfo ? '✅' : '❌'} Indicated information from web`);
  console.log(`   ${searchIndicators.details ? '✅' : '❌'} Provided detailed information (${thirdTurn.length} characters)`);

  const searchScore = Object.values(searchIndicators).filter(v => v).length;
  console.log(`\n   Web search score: ${searchScore}/4`);
  console.log(`   Rating: ${searchScore >= 3 ? '✅ Success' : searchScore >= 2 ? '⚠️ Partial success' : '❌ Failed'}`);
}
console.log();

// Overall assessment
console.log('═'.repeat(80));
console.log('🎯 Overall Assessment\n');

const successRate = (successfulTurns.length / conversations.length * 100).toFixed(0);
console.log(`✅ Success rate: ${successfulTurns.length}/${conversations.length} (${successRate}%)`);
console.log(`📝 Conversation completeness: ${totalMessages.count === 6 ? '✅ Complete' : '⚠️ Incomplete'}`);
console.log();

if (successRate === '100') {
  console.log('🎉 Test passed! Multi-turn conversation functionality is working correctly.');
} else {
  console.log('⚠️  Test partially failed, please check error logs.');
}

console.log('\n═'.repeat(80));
console.log('Test completed!');
console.log('═'.repeat(80));

// Clean up test data (optional)
console.log('\n🧹 Cleaning up test data...');
db.prepare('DELETE FROM conversations WHERE user_id = ?').run(testUserId);
console.log('✅ Test data cleaned up');
