import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProChat } from '@ant-design/pro-chat';
import {
  AuditOutlined,
  CalculatorOutlined,
  CheckCircleOutlined,
  CompassOutlined,
  FileSearchOutlined,
  SafetyOutlined
} from '@ant-design/icons';
import { Button, Layout, message, Tag } from 'antd';
import { sendChatMessage, getUserProfile } from '../services/api';
import { getCurrentUser, logout } from '../services/auth';
import AppHeader from '../components/AppHeader';

const { Content } = Layout;

const scenarios = [
  {
    icon: <CompassOutlined />,
    label: 'Student OSHC',
    title: 'International student',
    description: 'Compare OSHC-style cover, extras needs, budget, and visa context.',
    prompt:
      'I am an international student in Australia. Please help me compare suitable health cover options. My visa type is [enter visa], age is [enter age], monthly budget is [enter budget], and I care about [dental/optical/physio/hospital/emergency]. Explain the trade-offs and what I should verify with insurers.'
  },
  {
    icon: <SafetyOutlined />,
    label: 'Family cover',
    title: 'Family hospital + extras',
    description: 'Balance hospital cover, dental, optical, physio, and family budget.',
    prompt:
      'I need Australian health insurance advice for a family. Please compare hospital and extras options. Family members are [enter details], monthly budget is [enter budget], priority services are [enter services], and we want to understand waiting periods and out-of-pocket risks.'
  },
  {
    icon: <FileSearchOutlined />,
    label: 'New migrant',
    title: 'New migrant or worker',
    description: 'Check Medicare context, private cover need, and policy constraints.',
    prompt:
      'I recently moved to Australia or started working here. Please help me understand what health insurance cover might fit. My residency or visa status is [enter status], age is [enter age], location is [enter city], monthly budget is [enter budget], and current medical needs are [enter needs].'
  },
  {
    icon: <CalculatorOutlined />,
    label: 'Cost risk',
    title: 'Out-of-pocket check',
    description: 'Estimate where costs may appear before choosing a policy.',
    prompt:
      'Please help me identify possible out-of-pocket costs for Australian private health insurance. I am considering [hospital/extras/service], likely treatments are [enter treatments], budget is [enter budget], and I want to know which policy details or waiting periods I must verify before buying.'
  }
];

const advisorChecklist = [
  'Age, location, visa or residency status',
  'Monthly budget and preferred excess level',
  'Hospital, extras, dental, optical, or physio priorities',
  'Existing insurer, policy tier, and waiting period history',
  'Planned treatments or providers you already know'
];

const Chat = () => {
  const navigate = useNavigate();
  const chatWrapRef = useRef(null);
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

  const applyPrompt = async (prompt) => {
    const textarea = chatWrapRef.current?.querySelector('textarea');

    if (!textarea) {
      await navigator.clipboard?.writeText(prompt);
      message.info('Prompt copied. Paste it into the message box to continue.');
      return;
    }

    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype,
      'value'
    )?.set;

    nativeInputValueSetter?.call(textarea, prompt);
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    textarea.focus();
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
        <div className="advisor-workspace">
          <aside className="advisor-panel">
            <div className="advisor-panel-header">
              <Tag color="success">Australian users only</Tag>
              <h2>Start with the situation, not the product</h2>
              <p>
                Choose a common path, then add your budget, visa context, health needs,
                and insurer preferences before asking for a comparison.
              </p>
            </div>

            <div className="scenario-grid">
              {scenarios.map((scenario) => (
                <button
                  className="scenario-card"
                  key={scenario.title}
                  type="button"
                  onClick={() => applyPrompt(scenario.prompt)}
                >
                  <span className="scenario-icon">{scenario.icon}</span>
                  <span className="scenario-content">
                    <span className="scenario-label">{scenario.label}</span>
                    <strong>{scenario.title}</strong>
                    <span>{scenario.description}</span>
                  </span>
                </button>
              ))}
            </div>

            <section className="prep-panel" aria-label="Helpful details">
              <div className="prep-heading">
                <AuditOutlined />
                <span>What improves the recommendation</span>
              </div>
              <ul>
                {advisorChecklist.map((item) => (
                  <li key={item}>
                    <CheckCircleOutlined />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <div className="insight-strip">
              <div>
                <strong>Expect trade-offs</strong>
                <span>Price, inclusions, waiting periods, and verification questions.</span>
              </div>
              <Button type="primary" onClick={() => navigate('/insurance-summary')}>
                View saved history
              </Button>
            </div>
          </aside>

          <div className="chat-stage advisor-chat" ref={chatWrapRef}>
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
        </div>
      </Content>
    </Layout>
  );
};

export default Chat;
