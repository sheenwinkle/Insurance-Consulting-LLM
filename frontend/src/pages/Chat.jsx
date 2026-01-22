import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProChat } from '@ant-design/pro-chat';
import { Layout, Button, message, Avatar, Space } from 'antd';
import { LogoutOutlined, RobotOutlined, HistoryOutlined, UserOutlined, FunctionOutlined, FileTextOutlined, AppstoreOutlined, CalculatorOutlined } from '@ant-design/icons';
import { sendChatMessage, getUserProfile } from '../services/api';
import { getCurrentUser, logout } from '../services/auth';

const { Header, Content } = Layout;

const Chat = () => {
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
      const response = await sendChatMessage(lastMessage.content, sessionId);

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
      console.error('Chat error:', error);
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
        <div style={{ 
          fontSize: 'clamp(16px, 2.5vw, 20px)', 
          fontWeight: 'bold', 
          color: '#1890ff',
          display: 'flex',
          alignItems: 'center',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          maxWidth: '100%'
        }}>
          <RobotOutlined style={{ marginRight: 8, flexShrink: 0 }} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Health Insurance AI
          </span>
        </div>

        {/* Professional function buttons */}
        <Space size="middle" wrap>
          <Button
            type="default"
            icon={<FunctionOutlined />}
            onClick={() => navigate('/compare')}
            style={{ fontSize: 'clamp(12px, 1.5vw, 14px)' }}
          >
            Insurance Comparison
          </Button>
          <Button
            type="default"
            icon={<CalculatorOutlined />}
            onClick={() => navigate('/cost-chat')}
            style={{ fontSize: 'clamp(12px, 1.5vw, 14px)' }}
          >
            Cost Calculator
          </Button>
          <Button
            type="default"
            icon={<FileTextOutlined />}
            onClick={() => navigate('/insurance-summary')}
            style={{ fontSize: 'clamp(12px, 1.5vw, 14px)' }}
          >
            Insurance Summary
          </Button>
          <Button
            type="default"
            icon={<AppstoreOutlined />}
            onClick={() => navigate('/insurance-products')}
            style={{ fontSize: 'clamp(12px, 1.5vw, 14px)' }}
          >
            Browse Insurance
          </Button>
        </Space>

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
          helloMessage="Hello! I'm an Australian health insurance recommendation advisor. I can help you:
1. Recommend suitable insurance products based on your personal situation
2. Calculate personalized premiums
3. Compare different insurance products

💡 Tip: Click the [Profile] button in the top right to complete your profile and use the [Quick Recommend] feature!"
          placeholder="Enter your insurance requirements..."
          assistantMeta={{
            avatar: '🤖',
            title: 'AI Insurance Advisor'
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

export default Chat;

