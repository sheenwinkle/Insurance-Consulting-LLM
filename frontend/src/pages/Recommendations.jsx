import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Layout, 
  Card, 
  List, 
  Tag, 
  Space, 
  Typography, 
  Statistic, 
  Row, 
  Col, 
  Empty,
  Spin,
  message,
  Button,
  Divider,
  Tabs,
  Badge,
  Progress,
  Timeline
} from 'antd';
import {
  CheckCircleOutlined,
  CalendarOutlined,
  SafetyOutlined,
  HeartOutlined,
  EyeOutlined,
  MedicineBoxOutlined,
  TeamOutlined,
  ArrowLeftOutlined,
  StarOutlined,
  TrophyOutlined,
  BarChartOutlined,
  HistoryOutlined,
  FireOutlined
} from '@ant-design/icons';
import { 
  getRecommendations, 
  getRecommendationStats,
  getRecommendationSessions,
  getSessionRecommendations,
  getBestRecommendations,
  getRecommendationAnalytics
} from '../services/api';

const { Header, Content } = Layout;
const { Title, Text, Paragraph } = Typography;

const Recommendations = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [recommendations, setRecommendations] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [bestRecommendations, setBestRecommendations] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [selectedSession, setSelectedSession] = useState(null);
  const [sessionRecommendations, setSessionRecommendations] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [recsResponse, sessionsResponse, bestResponse, analyticsResponse] = await Promise.all([
        getRecommendations(),
        getRecommendationSessions(),
        getBestRecommendations(),
        getRecommendationAnalytics()
      ]);

      if (recsResponse.success) {
        setRecommendations(recsResponse.data);
      }

      if (sessionsResponse.success) {
        setSessions(sessionsResponse.data);
      }

      if (bestResponse.success) {
        setBestRecommendations(bestResponse.data);
      }

      if (analyticsResponse.success) {
        setAnalytics(analyticsResponse.data);
      }
    } catch (error) {
      console.error('Failed to fetch recommendations:', error);
      message.error('Failed to load recommendation history');
    } finally {
      setLoading(false);
    }
  };

  const handleSessionClick = async (sessionId) => {
    try {
      const response = await getSessionRecommendations(sessionId);
      if (response.success) {
        setSelectedSession(response.data.session);
        setSessionRecommendations(response.data.recommendations);
      }
    } catch (error) {
      message.error('Failed to load session details');
    }
  };

  const renderCoverageIcons = (coverage) => {
    const icons = [];
    if (coverage.hospital) icons.push({ icon: <SafetyOutlined />, label: 'Hospital', color: '#1890ff' });
    if (coverage.dental) icons.push({ icon: <HeartOutlined />, label: 'Dental', color: '#52c41a' });
    if (coverage.optical) icons.push({ icon: <EyeOutlined />, label: 'Optical', color: '#722ed1' });
    if (coverage.physio) icons.push({ icon: <MedicineBoxOutlined />, label: 'Physiotherapy', color: '#fa8c16' });
    if (coverage.extras) icons.push({ icon: <TeamOutlined />, label: 'Extras', color: '#eb2f96' });

    return (
      <Space size="small" wrap>
        {icons.map((item, index) => (
          <Tag key={index} icon={item.icon} color={item.color}>
            {item.label}
          </Tag>
        ))}
      </Space>
    );
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderScoreBadge = (score) => {
    let color = '#52c41a';
    let text = 'Excellent';
    if (score < 60) {
      color = '#ff4d4f';
      text = 'Poor';
    } else if (score < 80) {
      color = '#faad14';
      text = 'Good';
    }
    const formattedScore = typeof score === 'number' ? score.toFixed(2) : score;
    return <Badge color={color} text={`${text} (${formattedScore})`} />;
  };

  const renderSessionCard = (session) => (
    <Card
      hoverable
      size="small"
      style={{ marginBottom: 8 }}
      onClick={() => handleSessionClick(session.sessionId)}
    >
      <Space direction="vertical" size="small" style={{ width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text strong>{session.sessionType === 'chat' ? 'Chat Recommendation' : 'AI Recommendation'}</Text>
          <Tag color="blue">{session.totalRecommendations} recommendations</Tag>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            <CalendarOutlined /> {new Date(session.createdAt).toLocaleString('en-US')}
          </Text>
          {session.sessionScore > 0 && (
            <Progress 
              percent={typeof session.sessionScore === 'number' ? session.sessionScore.toFixed(2) : session.sessionScore} 
              size="small" 
              style={{ width: 60 }}
              strokeColor={session.sessionScore >= 80 ? '#52c41a' : session.sessionScore >= 60 ? '#faad14' : '#ff4d4f'}
            />
          )}
        </div>
      </Space>
    </Card>
  );

  return (
    <Layout style={{ minHeight: '100vh', background: '#f0f2f5' }}>
      <Header
        style={{
          background: '#fff',
          padding: '0 clamp(12px, 2vw, 24px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #f0f0f0',
          flexWrap: 'wrap',
          gap: '8px'
        }}
      >
        <Title level={3} style={{ margin: 0, fontSize: 'clamp(18px, 3vw, 24px)' }}>
          <SafetyOutlined style={{ marginRight: 8, color: '#1890ff' }} />
          Recommendation Center
        </Title>
        <Button 
          icon={<ArrowLeftOutlined />} 
          onClick={() => navigate('/chat')}
        >
          Back to Chat
        </Button>
      </Header>

      <Content style={{ padding: 'clamp(12px, 2vw, 24px)' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '100px 0' }}>
            <Spin size="large" />
          </div>
        ) : (
          <>
            {/* Enhanced Statistics Cards */}
            {analytics && (
              <Row gutter={16} style={{ marginBottom: 24 }}>
                <Col xs={24} sm={6}>
                  <Card>
                    <Statistic
                      title="Total Recommendations"
                      value={analytics.totalRecommendations}
                      prefix={<CheckCircleOutlined />}
                      valueStyle={{ color: '#3f8600' }}
                    />
                  </Card>
                </Col>
                <Col xs={24} sm={6}>
                  <Card>
                    <Statistic
                      title="Recommendation Sessions"
                      value={analytics.totalSessions}
                      prefix={<CalendarOutlined />}
                      valueStyle={{ color: '#1890ff' }}
                    />
                  </Card>
                </Col>
                <Col xs={24} sm={6}>
                  <Card>
                    <Statistic
                      title="Average Match Score"
                      value={analytics.averageScore}
                      suffix=""
                      prefix={<StarOutlined />}
                      valueStyle={{ color: '#722ed1' }}
                    />
                  </Card>
                </Col>
                <Col xs={24} sm={6}>
                  <Card>
                    <Statistic
                      title="Best Matches"
                      value={analytics.bestMatches}
                      prefix={<TrophyOutlined />}
                      valueStyle={{ color: '#fa8c16' }}
                    />
                  </Card>
                </Col>
              </Row>
            )}

            {/* Tab Content */}
            <Tabs 
              activeKey={activeTab} 
              onChange={setActiveTab}
              items={[
                {
                  key: 'all',
                  label: (
                    <span>
                      <HistoryOutlined />
                      All Recommendations
                    </span>
                  ),
                  children: (
                    <div>
                      {recommendations.length === 0 ? (
                        <Card>
                          <Empty 
                            description="No recommendation records yet"
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                          >
                            <Button type="primary" onClick={() => navigate('/chat')}>
                              Start Consultation
                            </Button>
                          </Empty>
                        </Card>
                      ) : (
                        <List
                          grid={{
                            gutter: 16,
                            xs: 1,
                            sm: 1,
                            md: 2,
                            lg: 2,
                            xl: 3,
                            xxl: 3
                          }}
                          dataSource={recommendations}
                          renderItem={(item) => (
                            <List.Item>
                              <Card
                                hoverable
                                style={{ height: '100%' }}
                                bodyStyle={{ padding: 0 }}
                              >
                                {/* Product Header */}
                                <div style={{ 
                                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                  padding: '20px',
                                  color: 'white'
                                }}>
                                  <Title level={4} style={{ color: 'white', margin: 0 }}>
                                    {item.product.name}
                                  </Title>
                                  <Text style={{ color: 'rgba(255,255,255,0.9)' }}>
                                    {item.product.provider}
                                  </Text>
                                  <div style={{ marginTop: 12 }}>
                                    <Text style={{ 
                                      fontSize: 28, 
                                      fontWeight: 'bold', 
                                      color: 'white' 
                                    }}>
                                      ${item.product.monthlyPremium}
                                    </Text>
                                    <Text style={{ color: 'rgba(255,255,255,0.9)', marginLeft: 8 }}>
                                      /mo
                                    </Text>
                                  </div>
                                </div>

                                {/* Product Details */}
                                <div style={{ padding: 20 }}>
                                  <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                                    {/* Recommendation Reason */}
                                    <div>
                                      <Text strong style={{ color: '#1890ff' }}>
                                        <CheckCircleOutlined /> Recommendation Reason
                                      </Text>
                                      <Paragraph 
                                        style={{ 
                                          marginTop: 8, 
                                          marginBottom: 0,
                                          padding: 12,
                                          background: '#f0f5ff',
                                          borderRadius: 4
                                        }}
                                      >
                                        {item.reason}
                                      </Paragraph>
                                    </div>

                                    {/* Coverage */}
                                    <div>
                                      <Text strong>Coverage</Text>
                                      <div style={{ marginTop: 8 }}>
                                        {renderCoverageIcons(item.product.coverage)}
                                      </div>
                                    </div>

                                    <Divider style={{ margin: '8px 0' }} />

                                    {/* Bottom Info */}
                                    <Space size="small" wrap>
                                      <Tag color="blue">{item.product.type}</Tag>
                                      {item.userAge && <Tag>Age: {item.userAge}</Tag>}
                                      {item.userBudget && <Tag>Budget: ${item.userBudget}/mo</Tag>}
                                    </Space>

                                    <Text type="secondary" style={{ fontSize: 12 }}>
                                      <CalendarOutlined /> Recommended: {formatDate(item.createdAt)}
                                    </Text>
                                  </Space>
                                </div>
                              </Card>
                            </List.Item>
                          )}
                        />
                      )}
                    </div>
                  )
                },
                {
                  key: 'sessions',
                  label: (
                    <span>
                      <BarChartOutlined />
                      Session History
                    </span>
                  ),
                  children: (
                    <Row gutter={16}>
                      <Col xs={24} lg={8}>
                        <Card title="Recommendation Sessions" size="small">
                          {sessions.length === 0 ? (
                            <Empty description="No session records" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                          ) : (
                            <div style={{ maxHeight: 400, overflowY: 'auto' }}>
                              {sessions.map(session => renderSessionCard(session))}
                            </div>
                          )}
                        </Card>
                      </Col>
                      <Col xs={24} lg={16}>
                        {selectedSession ? (
                          <Card title={`Session Details - ${selectedSession.sessionType === 'chat' ? 'Chat' : 'AI'}`}>
                            <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                              <div>
                                <Text strong>Session Information</Text>
                                <div style={{ marginTop: 8 }}>
                                  <Space wrap>
                                    <Tag>Recommendations: {selectedSession.totalRecommendations}</Tag>
                                    <Tag>Session Score: {typeof selectedSession.sessionScore === 'number' ? selectedSession.sessionScore.toFixed(2) : selectedSession.sessionScore}</Tag>
                                    <Tag>Created: {new Date(selectedSession.createdAt).toLocaleString('en-US')}</Tag>
                                  </Space>
                                </div>
                              </div>
                              <Divider />
                              <div>
                                <Text strong>Recommendation Details</Text>
                                <List
                                  dataSource={sessionRecommendations}
                                  renderItem={(rec) => (
                                    <List.Item>
                                      <Card size="small" style={{ width: '100%' }}>
                                        <Space direction="vertical" size="small" style={{ width: '100%' }}>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <Text strong>{rec.product.name}</Text>
                                            <Space>
                                              {rec.isBestMatch && <Tag color="gold"><TrophyOutlined /> Best Match</Tag>}
                                              {renderScoreBadge(rec.score)}
                                            </Space>
                                          </div>
                                          <Text type="secondary">{rec.reason}</Text>
                                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <Text>Priority: {rec.priority}</Text>
                                            <Text type="secondary">${rec.product.monthlyPremium}/mo</Text>
                                          </div>
                                        </Space>
                                      </Card>
                                    </List.Item>
                                  )}
                                />
                              </div>
                            </Space>
                          </Card>
                        ) : (
                          <Card>
                            <Empty description="Select a session to view details" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                          </Card>
                        )}
                      </Col>
                    </Row>
                  )
                },
                {
                  key: 'best',
                  label: (
                    <span>
                      <FireOutlined />
                      Best Recommendations
                    </span>
                  ),
                  children: (
                    <div>
                      {bestRecommendations.length === 0 ? (
                        <Card>
                          <Empty description="No best recommendations yet" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                        </Card>
                      ) : (
                        <List
                          grid={{
                            gutter: 16,
                            xs: 1,
                            sm: 1,
                            md: 2,
                            lg: 2,
                            xl: 3,
                            xxl: 3
                          }}
                          dataSource={bestRecommendations}
                          renderItem={(item) => (
                            <List.Item>
                              <Card
                                hoverable
                                style={{ 
                                  height: '100%',
                                  border: '2px solid #fa8c16'
                                }}
                                bodyStyle={{ padding: 0 }}
                              >
                                {/* Best Recommendation Header */}
                                <div style={{ 
                                  background: 'linear-gradient(135deg, #fa8c16 0%, #ff6b35 100%)',
                                  padding: '20px',
                                  color: 'white',
                                  position: 'relative'
                                }}>
                                  <div style={{ position: 'absolute', top: 8, right: 8 }}>
                                    <TrophyOutlined style={{ fontSize: 24, color: '#ffd700' }} />
                                  </div>
                                  <Title level={4} style={{ color: 'white', margin: 0 }}>
                                    {item.product.name}
                                  </Title>
                                  <Text style={{ color: 'rgba(255,255,255,0.9)' }}>
                                    {item.product.provider}
                                  </Text>
                                  <div style={{ marginTop: 12 }}>
                                    <Text style={{ 
                                      fontSize: 28, 
                                      fontWeight: 'bold', 
                                      color: 'white' 
                                    }}>
                                      ${item.product.monthlyPremium}
                                    </Text>
                                    <Text style={{ color: 'rgba(255,255,255,0.9)', marginLeft: 8 }}>
                                      /mo
                                    </Text>
                                  </div>
                                  <div style={{ marginTop: 8 }}>
                                    <Tag color="gold" style={{ color: '#000' }}>
                                      <StarOutlined /> Match Score: {typeof item.score === 'number' ? item.score.toFixed(2) : item.score}
                                    </Tag>
                                  </div>
                                </div>

                                {/* Product Details */}
                                <div style={{ padding: 20 }}>
                                  <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                                    {/* Recommendation Reason */}
                                    <div>
                                      <Text strong style={{ color: '#fa8c16' }}>
                                        <TrophyOutlined /> Best Recommendation Reason
                                      </Text>
                                      <Paragraph 
                                        style={{ 
                                          marginTop: 8, 
                                          marginBottom: 0,
                                          padding: 12,
                                          background: '#fff7e6',
                                          borderRadius: 4
                                        }}
                                      >
                                        {item.reason}
                                      </Paragraph>
                                    </div>

                                    <Divider style={{ margin: '8px 0' }} />

                                    {/* Bottom Info */}
                                    <Space size="small" wrap>
                                      <Tag color="orange">{item.product.type}</Tag>
                                      <Tag color="gold">Best Match</Tag>
                                    </Space>

                                    <Text type="secondary" style={{ fontSize: 12 }}>
                                      <CalendarOutlined /> Recommended: {formatDate(item.createdAt)}
                                    </Text>
                                  </Space>
                                </div>
                              </Card>
                            </List.Item>
                          )}
                        />
                      )}
                    </div>
                  )
                }
              ]}
            />
          </>
        )}
      </Content>
    </Layout>
  );
};

export default Recommendations;

