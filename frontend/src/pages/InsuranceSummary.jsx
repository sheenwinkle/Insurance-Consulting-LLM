import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProChat } from '@ant-design/pro-chat';
import { Layout, message } from 'antd';
import { sendSummaryMessage, getUserProfile } from '../services/api';
import { getCurrentUser } from '../services/auth';
import AppHeader from '../components/AppHeader';

const { Content } = Layout;

const InsuranceSummary = () => {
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

  const handleRequest = async (messages) => {
    try {
      const lastMessage = messages[messages.length - 1];
      const response = await sendSummaryMessage(lastMessage.content, sessionId);

      if (response.success) {
        if (!sessionId) {
          setSessionId(response.data.sessionId);
        }

        return new Response(response.data.message);
      }

      throw new Error(response.error?.message || 'Failed to send');
    } catch (error) {
      console.error('Insurance Summary chat error:', error);
      message.error(error.message || 'Failed to send, please try again');
      throw error;
    }
  };

  return (
    <Layout className="app-layout chat-page">
      <AppHeader
        title="Policy summary"
        subtitle="Plain-English cover notes and product trade-offs"
        currentUser={currentUser}
        avatarUrl={avatarUrl}
        navigate={navigate}
        showMainNav={false}
        backLabel="Back to advisor"
        onBack={() => navigate('/chat')}
      />

      <Content className="app-content" style={{ minHeight: 0 }}>
        <div className="chat-stage">
          <ProChat
            request={handleRequest}
            helloMessage={`Share an insurer, product name, or policy tier and I will produce a structured summary.

I can help with:
1. Key coverage points
2. Likely exclusions or waiting-period questions to verify
3. Suitability for students, families, visitors, or workers
4. Points to confirm on the insurer's official website`}
            placeholder="Enter a product or insurer to summarize..."
            assistantMeta={{
              avatar: 'AI',
              title: 'Policy analyst'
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

export default InsuranceSummary;
