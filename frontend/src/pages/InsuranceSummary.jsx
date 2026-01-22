import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProChat } from '@ant-design/pro-chat';
import { Layout, Button, message, Avatar, Typography } from 'antd';
import { ArrowLeftOutlined, FileTextOutlined, UserOutlined } from '@ant-design/icons';
import { sendSummaryMessage, getUserProfile } from '../services/api';
import { getCurrentUser } from '../services/auth';

const { Header, Content } = Layout;
const { Title } = Typography;

const InsuranceSummary = () => {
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

  const handleRequest = async (messages) => {
    try {
      // Get last user message
      const lastMessage = messages[messages.length - 1];

      // Call Insurance Summary API
      const response = await sendSummaryMessage(lastMessage.content, sessionId);

      if (response.success) {
        // Save session ID
        if (!sessionId) {
          setSessionId(response.data.sessionId);
        }

        // Return AI response
        return new Response(response.data.message);
      } else {
        throw new Error(response.error?.message || 'Failed to send');
      }
    } catch (error) {
      console.error('Insurance Summary chat error:', error);
      message.error(error.message || 'Failed to send, please try again');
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/chat')}
          >
            Back
          </Button>
          <Title level={4} style={{ margin: 0, color: '#1890ff', fontSize: 'clamp(16px, 2.5vw, 20px)' }}>
            <FileTextOutlined style={{ marginRight: 8 }} />
            Insurance Summary - Professional Service
          </Title>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <Avatar
            size={32}
            src={avatarUrl}
            icon={<UserOutlined />}
          />
          <span style={{ fontSize: 'clamp(12px, 1.5vw, 14px)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '150px' }}>
            {currentUser?.username}
          </span>
        </div>
      </Header>

      <Content style={{ padding: 'clamp(12px, 2vw, 24px)', overflow: 'hidden' }}>
        <ProChat
          request={handleRequest}
          helloMessage="Hello! I'm a professional insurance product summary advisor. I can help you:
1. Summarize key information about specific insurance products (e.g., Allianz OSHC Student Insurance)
2. Compare different product versions of the same brand (Basic/Medium/Top)
3. Analyze product coverage, pricing, and target audience
4. Explain insurance terms and professional terminology

💡 Tip: Please tell me the insurance product name or brand you want to know about.
Example: &quot;Help me summarize Medibank Basic Hospital&quot;"
          placeholder="Enter your insurance summary request..."
          assistantMeta={{
            avatar: '📋',
            title: 'Insurance Summary Bot'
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

export default InsuranceSummary;
