// 测试网络搜索工具
import { searchInsuranceOnlineTool } from './src/tools/insuranceTools.js';
import dotenv from 'dotenv';

dotenv.config();

async function testOnlineSearch() {
  console.log('🧪 测试网络搜索保险工具...\n');

  // 检查 API Key
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'YOUR_GEMINI_API_KEY_HERE') {
    console.error('❌ 错误：未配置 GEMINI_API_KEY');
    console.log('\n请在 backend 目录创建 .env 文件，添加：');
    console.log('GEMINI_API_KEY=你的API密钥\n');
    process.exit(1);
  }

  try {
    console.log('测试案例：搜索 "Allianz OSHC" 保险\n');
    console.log('调用 search_insurance_online 工具...\n');

    const result = await searchInsuranceOnlineTool.func({
      insuranceName: 'Allianz OSHC',
      additionalInfo: 'single student price coverage'
    });

    console.log('✅ 搜索成功！\n');
    console.log('返回结果：');
    console.log('─'.repeat(80));
    console.log(result);
    console.log('─'.repeat(80));

  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    console.error('详细错误:', error);
  }
}

testOnlineSearch().catch(console.error);
