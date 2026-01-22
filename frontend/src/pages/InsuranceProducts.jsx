import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout, Card, Row, Col, Tag, Button, Spin, message, Typography } from 'antd';
import { ArrowLeftOutlined, DollarOutlined, SafetyOutlined, FileTextOutlined, StarOutlined } from '@ant-design/icons';

const { Header, Content } = Layout;
const { Title, Text, Paragraph } = Typography;

const InsuranceProducts = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    // Mock insurance product data
    const mockProducts = [
      {
        id: 1,
        name: 'Bupa Basic Health Cover',
        provider: 'Bupa',
        type: 'Hospital Cover',
        price: '$120/mo',
        rating: 4.5,
        coverage: ['Public Hospital', 'Private Shared Room', 'Emergency'],
        highlight: 'Great Value',
        description: 'Suitable for budget-conscious individuals and families, providing basic medical coverage.',
        website: 'https://www.bupa.com.au/health-insurance'
      },
      {
        id: 2,
        name: 'Medibank Complete Plan',
        provider: 'Medibank',
        type: 'Hospital + Extras',
        price: '$280/mo',
        rating: 4.8,
        coverage: ['Public/Private Hospital', 'Dental', 'Optical', 'Physio', 'Psychology'],
        highlight: 'Comprehensive',
        description: 'Covers hospital treatment and daily medical services, suitable for families and middle-aged.',
        website: 'https://www.medibank.com.au/health-insurance/'
      },
      {
        id: 3,
        name: 'NIB Premium Health Cover',
        provider: 'NIB',
        type: 'Hospital Cover',
        price: '$180/mo',
        rating: 4.3,
        coverage: ['Private Single Room', 'Surgery', 'Rehabilitation'],
        highlight: 'Private Priority',
        description: 'Better medical environment and services, suitable for those seeking quality care.',
        website: 'https://www.nib.com.au/health-insurance'
      },
      {
        id: 4,
        name: 'HCF Family Plan',
        provider: 'HCF',
        type: 'Family Cover',
        price: '$450/mo',
        rating: 4.7,
        coverage: ['Family Coverage', 'Pediatric', 'Maternity', 'Dental', 'Glasses'],
        highlight: 'Family Choice',
        description: 'Designed for families, covering all family members\' medical needs.',
        website: 'https://www.hcf.com.au/'
      },
      {
        id: 5,
        name: 'AHM Economy Cover',
        provider: 'AHM',
        type: 'Basic Cover',
        price: '$85/mo',
        rating: 4.0,
        coverage: ['Public Hospital', 'Basic Emergency', 'Ambulance'],
        highlight: 'Best Value',
        description: 'Most economical health insurance option, meets Medicare Levy exemption requirements.',
        website: 'https://www.ahm.com.au/health-insurance'
      },
      {
        id: 6,
        name: 'Medibank Premium Plus',
        provider: 'Medibank',
        type: 'Premium Cover',
        price: '$380/mo',
        rating: 4.9,
        coverage: ['Top Private Hospitals', 'Choose Doctor', 'All Surgery', 'Full Dental', 'Overseas Emergency'],
        highlight: 'Premium Service',
        description: 'Highest level health insurance, providing comprehensive coverage and premium medical services.',
        website: 'https://www.medibank.com.au/health-insurance/'
      }
    ];

    setProducts(mockProducts);
  }, []);

  const getRatingColor = (rating) => {
    if (rating >= 4.5) return '#52c41a';
    if (rating >= 4.0) return '#1890ff';
    return '#faad14';
  };

  const getTypeColor = (type) => {
    const colors = {
      'Hospital Cover': 'blue',
      'Hospital + Extras': 'purple',
      'Family Cover': 'green',
      'Basic Cover': 'orange',
      'Premium Cover': 'gold'
    };
    return colors[type] || 'default';
  };

  return (
    <Layout style={{ minHeight: '100vh', background: '#f0f2f5' }}>
      <Header
        style={{
          background: '#fff',
          borderBottom: '1px solid #f0f0f0',
          padding: '0 clamp(12px, 2vw, 24px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/chat')}
          >
            Back to Chat
          </Button>
          <Title level={3} style={{ margin: 0, color: '#1890ff', fontSize: 'clamp(18px, 3vw, 24px)' }}>
            <SafetyOutlined style={{ marginRight: 8 }} />
            Browse Insurance Products
          </Title>
        </div>
      </Header>

      <Content style={{ padding: 'clamp(12px, 2vw, 24px)' }}>
        <div style={{ marginBottom: 24 }}>
          <Paragraph style={{ fontSize: 'clamp(14px, 2vw, 16px)', color: '#666' }}>
            Browse our curated Australian health insurance products. Each product offers different coverage and pricing options.
            Click on product cards for more details, or return to chat for AI-recommended insurance plans.
          </Paragraph>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '100px 0' }}>
            <Spin size="large" tip="Loading insurance products..." />
          </div>
        ) : (
          <Row gutter={[16, 16]}>
            {products.map(product => (
              <Col xs={24} sm={12} lg={8} key={product.id}>
                <Card
                  hoverable
                  style={{ height: '100%' }}
                  cover={
                    <div
                      style={{
                        background: 'linear-gradient(135deg, #3B82F6 0%, #06B6D4 100%)',
                        height: 120,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#fff',
                        fontSize: 24,
                        fontWeight: 'bold'
                      }}
                    >
                      {product.provider}
                    </div>
                  }
                >
                  <div style={{ marginBottom: 12 }}>
                    <Title level={4} style={{ marginBottom: 8 }}>
                      {product.name}
                    </Title>
                    <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                      <Tag color={getTypeColor(product.type)}>{product.type}</Tag>
                      <Tag color="red">{product.highlight}</Tag>
                      <Tag color={getRatingColor(product.rating)}>
                        <StarOutlined /> {product.rating}
                      </Tag>
                    </div>
                  </div>

                  <Paragraph style={{ color: '#666', minHeight: 60 }}>
                    {product.description}
                  </Paragraph>

                  <div style={{ marginBottom: 16 }}>
                    <Text strong style={{ fontSize: 24, color: '#1890ff' }}>
                      <DollarOutlined /> {product.price}
                    </Text>
                  </div>

                  <div style={{ marginBottom: 16 }}>
                    <Text strong style={{ display: 'block', marginBottom: 8 }}>
                      <SafetyOutlined /> Coverage:
                    </Text>
                    {product.coverage.map((item, index) => (
                      <Tag key={index} style={{ marginBottom: 4 }}>
                        {item}
                      </Tag>
                    ))}
                  </div>

                  <Button
                    type="primary"
                    block
                    icon={<FileTextOutlined />}
                    onClick={() => {
                      window.open(product.website, '_blank');
                    }}
                  >
                    View Details
                  </Button>
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </Content>
    </Layout>
  );
};

export default InsuranceProducts;
