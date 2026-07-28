import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProChat } from '@ant-design/pro-chat';
import { Layout, message } from 'antd';
import { sendCostChatMessage, getUserProfile } from '../services/api';
import { getCurrentUser, logout } from '../services/auth';
import AppHeader from '../components/AppHeader';

const { Content } = Layout;

const CostChat = () => {
  const navigate = useNavigate();
  const [sessionId, setSessionId] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const currentUser = getCurrentUser();

  useEffect(() => {
    const fetchUserAvatar = async () => {
      try {
        const response = await getUserProfile();
        if (response.success && response.data && response.data.avatar_url) {
          setAvatarUrl(response.data.avatar_url);
        }
      } catch (error) {
        console.error('Failed to fetch user avatar:', error);
      }
    };

    fetchUserAvatar();
  }, []);

  const handleLogout = () => {
    logout();
    message.success('Signed out');
    navigate('/login');
  };

  const handleRequest = async (messages) => {
    try {
      const lastMessage = messages[messages.length - 1];
      const response = await sendCostChatMessage(lastMessage.content, sessionId);

      if (response.success) {
        if (!sessionId) {
          setSessionId(response.data.sessionId);
        }

        return new Response(response.data.message);
      }

      throw new Error(response.error?.message || 'Failed to send message');
    } catch (error) {
      console.error('Cost chat error:', error);
      message.error(error.message || 'Failed to send message, please try again');
      throw error;
    }
  };

  return (
    <Layout className="app-layout chat-page">
      <AppHeader
        title="Medical cost check"
        subtitle="Public, private, rebate, and out-of-pocket estimates"
        currentUser={currentUser}
        avatarUrl={avatarUrl}
        navigate={navigate}
        onLogout={handleLogout}
        showMainNav={false}
        backLabel="Back to advisor"
        onBack={() => navigate('/chat')}
      />

      <Content className="app-content" style={{ minHeight: 0 }}>
        <div className="chat-stage">
          <ProChat
            request={handleRequest}
            helloMessage={`I can estimate Australian medical cost ranges for common procedures.

Ask about a procedure, your age, and whether you are considering public hospital, private hospital, or using private health insurance. I can outline likely costs, Medicare rebates, and out-of-pocket differences.

Examples:
- How much could an appendectomy cost in a private hospital?
- What is the difference between public and private hospital costs?
- How much might insurance reduce out-of-pocket cost?`}
            placeholder="Ask about a medical procedure and expected cost..."
            assistantMeta={{
              avatar: 'AI',
              title: 'Cost analyst'
            }}
            userMeta={{
              avatar: avatarUrl || 'You',
              title: currentUser?.username || 'User'
            }}
            actions={{
              render: () => null
            }}
            style={{
              height: '100%',
              background: 'transparent',
              borderRadius: 8
            }}
          />
        </div>
      </Content>
    </Layout>
  );
};

export default CostChat;
