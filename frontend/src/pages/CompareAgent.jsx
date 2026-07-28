import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProChat } from '@ant-design/pro-chat';
import { Button, Card, Layout, message, Space, Tag } from 'antd';
import { sendCompareMessage, getUserProfile, listProducts, seedInsuranceData } from '../services/api';
import { getCurrentUser } from '../services/auth';
import AppHeader from '../components/AppHeader';

const { Content } = Layout;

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
          const seedResp = await seedInsuranceData(false);
          if (seedResp?.success) {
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
      }
      throw new Error(response.error?.message || 'Failed to send');
    } catch (error) {
      message.error(error.message || 'Failed to send, please retry');
      throw error;
    }
  };

  const templates = [
    'Compare Bupa Basic Hospital and Medibank Basic Hospital',
    'Compare AHM Comprehensive Extras, NIB Standard Extras, and HCF Top Hospital',
    'Compare Allianz OSHC and Medibank OSHC for international students',
    'Budget around $50/month: compare entry-level hospital plans for a 25-year-old'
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
    <Layout className="app-layout chat-page">
      <AppHeader
        title="Insurance comparison"
        subtitle="Structured side-by-side policy analysis"
        currentUser={currentUser}
        avatarUrl={avatarUrl}
        navigate={navigate}
        showMainNav={false}
        backLabel="Back to advisor"
        onBack={() => navigate('/chat')}
      />

      <Content className="app-content" style={{ minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <Card size="small" style={{ marginBottom: 14 }}>
          <Space direction="vertical" size="small" style={{ width: '100%' }}>
            {hotProducts.length > 0 && (
              <div>
                <Tag color="cyan">Products loaded</Tag>
                <Space wrap style={{ marginTop: 8 }}>
                  {hotProducts.map((p, idx) => {
                    const other = hotProducts[(idx + 1) % hotProducts.length] || p;
                    const text = `Compare ${p.name} and ${other.name}`;
                    return (
                      <Button key={p.id || `${p.name}-${idx}`} size="small" onClick={() => prefillTemplate(text)}>
                        {p.provider ? `${p.provider}: ${p.name}` : p.name}
                      </Button>
                    );
                  })}
                </Space>
              </div>
            )}

            {commonCombos.length > 0 && (
              <div>
                <Tag color="geekblue">Common pairs</Tag>
                <Space wrap style={{ marginTop: 8 }}>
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
              </div>
            )}

            <div>
              <Tag>Examples</Tag>
              <Space wrap style={{ marginTop: 8 }}>
                {templates.map((t, idx) => (
                  <Button key={`tpl-${idx}`} size="small" onClick={() => prefillTemplate(t)}>
                    {t}
                  </Button>
                ))}
              </Space>
            </div>
          </Space>
        </Card>

        <div ref={chatWrapRef} className="chat-stage" style={{ flex: 1, minHeight: 0 }}>
          <ProChat
            request={handleRequest}
            helloMessage={`I can compare 2 to 4 Australian health insurance products and produce a structured report.

Send product names, insurer names, or a scenario. I will compare coverage, likely suitability, premium trade-offs, and points to verify on official insurer pages.`}
            placeholder="Type 2 to 4 product names to compare..."
            assistantMeta={{ avatar: 'AI', title: 'Comparison analyst' }}
            userMeta={{ avatar: avatarUrl || 'You', title: currentUser?.username || 'User' }}
            actions={{ render: () => null }}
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
}
