import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProChat } from '@ant-design/pro-chat';
import { Layout, message } from 'antd';
import { sendChatMessage, getUserProfile } from '../services/api';
import { getCurrentUser, logout } from '../services/auth';
import AppHeader from '../components/AppHeader';

const { Content } = Layout;

const Chat = () => {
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
      const response = await sendChatMessage(lastMessage.content, sessionId);

      if (response.success) {
        if (!sessionId) {
          setSessionId(response.data.sessionId);
        }

        return new Response(response.data.message);
      }

      throw new Error(response.error?.message || 'Failed to send message');
    } catch (error) {
      console.error('Chat error:', error);
      message.error(error.message || 'Failed to send message, please try again');
      throw error;
    }
  };

  return (
    <Layout className="app-layout chat-page">
      <AppHeader
        currentUser={currentUser}
        avatarUrl={avatarUrl}
        navigate={navigate}
        onLogout={handleLogout}
      />

      <Content className="app-content" style={{ minHeight: 0 }}>
        <div className="chat-stage">
          <ProChat
            request={handleRequest}
            helloMessage={`Welcome to CoverWise Australia.

Tell me your visa status, age, budget, preferred hospital/extras cover, and any needs such as dental, optical, physio, or family cover. I can compare options, explain trade-offs, and save the recommendation history to your account.

This is general information for Australian users only. Please verify final policy wording and pricing with the insurer before purchasing.`}
            placeholder="Describe your health cover needs..."
            assistantMeta={{
              avatar: 'AI',
              title: 'CoverWise advisor'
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

export default Chat;
