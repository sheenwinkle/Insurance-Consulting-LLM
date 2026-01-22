import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProChat } from '@ant-design/pro-chat';
import { Layout, Button, message, Avatar, Tag } from 'antd';
import { LogoutOutlined, HistoryOutlined, UserOutlined, CalculatorOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { sendCostChatMessage, getUserProfile } from '../services/api';
import { getCurrentUser, logout } from '../services/auth';

const { Header, Content } = Layout;

const CostChat = () => {
  const navigate = useNavigate();
  const [sessionId, setSessionId] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const currentUser = getCurrentUser();

  // Fetch user avatar
  useEffect(() => {
    const fetchUserAvatar = async () => {
      try {
        const response = await getUserProfile();
        if (response.success && response.data && response.data.avatar_url) {
          setAvatarUrl(response.data.avatar_url);
        }
      } catch (error) {
        console.error('Failed to fetch user avatar:', error);
        // Silently fail, use default avatar
      }
    };

    fetchUserAvatar();
  }, []);

  const handleLogout = () => {
    logout();
    message.success('Logged out successfully');
    navigate('/login');
  };

  const handleRequest = async (messages) => {
    try {
      // Get the last user message
      const lastMessage = messages[messages.length - 1];

      // Send message to backend
      const response = await sendCostChatMessage(lastMessage.content, sessionId);

      if (response.success) {
        // Save session ID
        if (!sessionId) {
          setSessionId(response.data.sessionId);
        }

        // Return AI response
        return new Response(response.data.message);
      } else {
        throw new Error(response.error?.message || 'Failed to send message');
      }
    } catch (error) {
      console.error('Cost chat error:', error);
      message.error(error.message || 'Failed to send message, please try again');
      throw error;
    }
  };

  return (
    <Layout style={{ height: '100vh' }}>
      <Header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: '#fff',
          borderBottom: '1px solid #f0f0f0',
          padding: '0 clamp(12px, 2vw, 24px)',
          flexWrap: 'wrap',
          gap: '8px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/chat')}
          >
            Back to Home
          </Button>
          <div style={{ 
            fontSize: 'clamp(16px, 2.5vw, 20px)', 
            fontWeight: 'bold', 
            color: '#52c41a',
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px'
          }}>
            <CalculatorOutlined style={{ marginRight: 8, flexShrink: 0 }} />
            <span>Medical Cost Calculator</span>
            <Tag color="green" style={{ flexShrink: 0 }}>
              Fast Calculation
            </Tag>
          </div>
        </div>

        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 'clamp(8px, 1vw, 12px)',
          flexWrap: 'wrap',
          justifyContent: 'flex-end'
        }}>
          <Avatar
            size={32}
            src={avatarUrl}
            icon={<UserOutlined />}
            style={{ flexShrink: 0 }}
          />
          <span style={{ 
            fontSize: 'clamp(12px, 1.5vw, 14px)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: '150px'
          }}>
            Welcome, {currentUser?.username}
          </span>
          <Button
            type="primary"
            icon={<UserOutlined />}
            onClick={() => navigate('/profile')}
            style={{ fontSize: 'clamp(12px, 1.5vw, 14px)' }}
          >
            Profile
          </Button>
          <Button
            icon={<HistoryOutlined />}
            onClick={() => navigate('/recommendations')}
            style={{ fontSize: 'clamp(12px, 1.5vw, 14px)' }}
          >
            History
          </Button>
          <Button
            icon={<LogoutOutlined />}
            onClick={handleLogout}
            style={{ fontSize: 'clamp(12px, 1.5vw, 14px)' }}
          >
            Logout
          </Button>
        </div>
      </Header>

      <Content style={{ padding: 24, overflow: 'hidden' }}>
        <ProChat
          request={handleRequest}
          helloMessage="Hello! I'm a medical cost calculation expert. I can help you:

💰 Calculate various medical costs
✅ Compare public vs private hospital costs
📊 Analyze cost differences with vs without insurance
🔍 Provide detailed cost breakdowns and savings suggestions

💡 Example questions:
• I'm 25 years old, how much does an appendectomy cost?
• How much does heart bypass surgery cost?
• How much can I save with insurance?
• What's the cost difference between public and private hospitals?

Please tell me your age and the medical procedure you need to inquire about, and I'll calculate it in detail for you!"
          placeholder="Enter your medical cost question... (e.g., I'm 25 years old, how much does an appendectomy cost?)"
          assistantMeta={{
            avatar: '💰',
            title: 'Cost Calculation Expert'
          }}
          userMeta={{
            avatar: avatarUrl || '👤',
            title: currentUser?.username || 'User'
          }}
          actions={{
            render: () => null
          }}
          style={{
            height: '100%',
            background: '#fff',
            borderRadius: 8,
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
          }}
        />
      </Content>
    </Layout>
  );
};

export default CostChat;

