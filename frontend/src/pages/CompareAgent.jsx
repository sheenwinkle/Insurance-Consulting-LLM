import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProChat } from '@ant-design/pro-chat';
import { Layout, Button, message, Avatar, Typography, Space, Card } from 'antd';
import { ArrowLeftOutlined, SwapOutlined, UserOutlined } from '@ant-design/icons';
import { sendCompareMessage, getUserProfile, listProducts, seedInsuranceData } from '../services/api';
import { getCurrentUser } from '../services/auth';

const { Header, Content } = Layout;
const { Title } = Typography;

export default function CompareAgent() {
  const navigate = useNavigate();
  const [sessionId, setSessionId] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const currentUser = getCurrentUser();
  const chatWrapRef = useRef(null);
  const [hotProducts, setHotProducts] = useState([]);
  const [commonCombos, setCommonCombos] = useState([]);

  useEffect(() => {
    const fetchUserAvatar = async () => {
      try {
        const response = await getUserProfile();
        if (response.success && response.data && response.data.avatar_url) {
          setAvatarUrl(response.data.avatar_url);
        }
      } catch {
        // ignore
      }
    };
    fetchUserAvatar();

    const fetchHot = async () => {
      try {
        let resp = await listProducts({});
        if (resp?.success && Array.isArray(resp.data) && resp.data.length === 0) {
          // No products available; trigger seed then reload
          const seedResp = await seedInsuranceData(false);
          if (seedResp?.success) {
            message.success('No data found. Auto-seeded demo data.');
            resp = await listProducts({});
          }
        }
        if (resp?.success && Array.isArray(resp.data)) {
          const items = resp.data.slice(0, 6);
          setHotProducts(items);
          const pairs = [];
          for (let i = 0; i + 1 < items.length && pairs.length < 3; i += 2) {
            pairs.push([items[i], items[i + 1]]);
          }
          setCommonCombos(pairs);
        }
      } catch {
        // ignore
      }
    };
    fetchHot();
  }, []);

  const handleRequest = async (messages) => {
    try {
      const lastMessage = messages[messages.length - 1];
      const response = await sendCompareMessage(lastMessage.content, sessionId);
      if (response.success) {
        if (!sessionId) setSessionId(response.data.sessionId);
        return new Response(response.data.message);
      } else {
        throw new Error(response.error?.message || 'Failed to send');
      }
    } catch (error) {
      message.error(error.message || 'Failed to send, please retry');
      throw error;
    }
  };

  const templates = [
    'Compare Bupa Basic Hospital and Medibank Basic Hospital',
    'Compare AHM Comprehensive Extras, NIB Standard Extras, HCF Top Hospital',
    'Compare Allianz OSHC and Medibank OSHC (for international students)',
    'Budget around $50/month: compare two entry-level hospital plans for a 25-year-old'
  ];

  const prefillTemplate = (text) => {
    try {
      const root = chatWrapRef.current;
      if (!root) return;
      const textarea = root.querySelector('textarea');
      if (textarea) {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
        if (setter) setter.call(textarea, text);
        const ev = new Event('input', { bubbles: true });
        textarea.dispatchEvent(ev);
        textarea.focus();
        message.success('Template filled. Press Enter to send.');
      } else {
        navigator.clipboard?.writeText(text);
        message.success('Copied template to clipboard');
      }
    } catch {
      navigator.clipboard?.writeText(text);
      message.success('Copied template to clipboard');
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
          padding: '0 24px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/chat')}>
            Back
          </Button>
          <Title level={4} style={{ margin: 0, color: '#1890ff' }}>
            <SwapOutlined style={{ marginRight: 8 }} />
            Insurance Comparison
          </Title>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Avatar size={32} src={avatarUrl} icon={<UserOutlined />} />
          <span>{currentUser?.username}</span>
        </div>
      </Header>

      <Content style={{ padding: 24, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <Card size="small" style={{ marginBottom: 12 }}>
          <div style={{ marginBottom: 8, fontWeight: 500 }}>Quick Templates</div>
          {hotProducts.length > 0 && (
            <>
              <div style={{ marginBottom: 6 }}>Hot Products</div>
              <Space wrap style={{ marginBottom: 8 }}>
                {hotProducts.map((p, idx) => {
                  const other = hotProducts[(idx + 1) % hotProducts.length] || p;
                  const text = `Compare ${p.name} and ${other.name}`;
                  return (
                    <Button key={p.id || `${p.name}-${idx}`} size="small" onClick={() => prefillTemplate(text)}>
                      {p.provider ? `${p.provider} · ${p.name}` : p.name}
                    </Button>
                  );
                })}
              </Space>
            </>
          )}
          {commonCombos.length > 0 && (
            <>
              <div style={{ marginBottom: 6 }}>Common Combos</div>
              <Space wrap style={{ marginBottom: 8 }}>
                {commonCombos.map((pair, idx) => {
                  const [a, b] = pair;
                  const text = `Compare ${a.name} and ${b.name}`;
                  return (
                    <Button key={`${a.id}-${b.id}-${idx}`} size="small" onClick={() => prefillTemplate(text)}>
                      {a.name} vs {b.name}
                    </Button>
                  );
                })}
              </Space>
            </>
          )}
          <div style={{ marginBottom: 6 }}>Examples</div>
          <Space wrap>
            {templates.map((t, idx) => (
              <Button key={`tpl-${idx}`} size="small" onClick={() => prefillTemplate(t)}>
                {t}
              </Button>
            ))}
          </Space>
        </Card>

        <div ref={chatWrapRef} style={{ flex: 1, minHeight: 0 }}>
          <ProChat
            request={handleRequest}
            helloMessage={
              'Hi! I am your Insurance Comparison Agent.\n' +
              'I can compare 2-4 specific products and produce a structured report (differences, suitability, recommendations).\n\n' +
              'Examples:\n' +
              '- Compare Bupa Basic Hospital and Medibank Basic Hospital\n' +
              '- Compare AHM Comprehensive Extras, NIB Standard Extras, HCF Top Hospital\n\n' +
              'You can also paste product names directly, and I will recognize them.'
            }
            placeholder="Type 2-4 product names to compare..."
            assistantMeta={{ avatar: '⚖️', title: 'Comparison Agent' }}
            userMeta={{ avatar: avatarUrl || '👤', title: currentUser?.username || 'User' }}
            actions={{ render: () => null }}
            style={{
              height: '100%',
              background: '#fff',
              borderRadius: 8,
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
            }}
          />
        </div>
      </Content>
    </Layout>
  );
}

