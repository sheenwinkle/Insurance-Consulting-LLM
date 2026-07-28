import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout, Card, Row, Col, Tag, Button, Spin, Typography, Space } from 'antd';
import {
  ArrowLeftOutlined,
  DollarOutlined,
  FileTextOutlined,
  SafetyOutlined,
  StarOutlined
} from '@ant-design/icons';

const { Content } = Layout;
const { Text, Paragraph } = Typography;

const InsuranceProducts = () => {
  const navigate = useNavigate();
  const [loading] = useState(false);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    setProducts([
      {
        id: 1,
        name: 'Bupa Basic Health Cover',
        provider: 'Bupa',
        type: 'Hospital Cover',
        price: '$120/mo',
        rating: 4.5,
        coverage: ['Public hospital', 'Private shared room', 'Emergency'],
        highlight: 'Value',
        description: 'Entry hospital cover for budget-conscious singles and families.',
        website: 'https://www.bupa.com.au/health-insurance'
      },
      {
        id: 2,
        name: 'Medibank Complete Plan',
        provider: 'Medibank',
        type: 'Hospital + Extras',
        price: '$280/mo',
        rating: 4.8,
        coverage: ['Hospital', 'Dental', 'Optical', 'Physio', 'Psychology'],
        highlight: 'Comprehensive',
        description: 'Hospital and everyday extras coverage for broader household needs.',
        website: 'https://www.medibank.com.au/health-insurance/'
      },
      {
        id: 3,
        name: 'NIB Premium Health Cover',
        provider: 'NIB',
        type: 'Hospital Cover',
        price: '$180/mo',
        rating: 4.3,
        coverage: ['Private room', 'Surgery', 'Rehabilitation'],
        highlight: 'Private care',
        description: 'Private-hospital oriented cover for users seeking more choice.',
        website: 'https://www.nib.com.au/health-insurance'
      },
      {
        id: 4,
        name: 'HCF Family Plan',
        provider: 'HCF',
        type: 'Family Cover',
        price: '$450/mo',
        rating: 4.7,
        coverage: ['Family cover', 'Paediatric', 'Maternity', 'Dental', 'Optical'],
        highlight: 'Family',
        description: 'A family-focused mix of hospital and extras benefits.',
        website: 'https://www.hcf.com.au/'
      },
      {
        id: 5,
        name: 'AHM Economy Cover',
        provider: 'AHM',
        type: 'Basic Cover',
        price: '$85/mo',
        rating: 4.0,
        coverage: ['Public hospital', 'Emergency', 'Ambulance'],
        highlight: 'Budget',
        description: 'Lower-cost cover for users who mainly need basic hospital protection.',
        website: 'https://www.ahm.com.au/health-insurance'
      },
      {
        id: 6,
        name: 'Medibank Premium Plus',
        provider: 'Medibank',
        type: 'Premium Cover',
        price: '$380/mo',
        rating: 4.9,
        coverage: ['Top hospitals', 'Doctor choice', 'Surgery', 'Dental', 'Emergency overseas'],
        highlight: 'Premium',
        description: 'Broader private coverage and extras for users prioritising choice.',
        website: 'https://www.medibank.com.au/health-insurance/'
      }
    ]);
  }, []);

  const getTypeColor = (type) => {
    const colors = {
      'Hospital Cover': 'cyan',
      'Hospital + Extras': 'geekblue',
      'Family Cover': 'green',
      'Basic Cover': 'gold',
      'Premium Cover': 'volcano'
    };
    return colors[type] || 'default';
  };

  return (
    <Layout className="app-layout">
      <header className="app-header">
        <div className="app-brand">
          <span className="brand-mark">
            <SafetyOutlined />
          </span>
          <div>
            <h1>Product directory</h1>
            <p>Representative Australian health cover options</p>
          </div>
        </div>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/chat')}>
          Back to advisor
        </Button>
      </header>

      <Content className="app-content">
        <div className="content-intro">
          <div className="page-kicker">Browse plans</div>
          <h2>Scan cover types, price ranges, and insurer links.</h2>
          <p>
            These cards are a curated reference layer for the demo. Use them as a starting point,
            then confirm live benefits, exclusions, waiting periods, and premiums on the insurer's website.
          </p>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '100px 0' }}>
            <Spin size="large" tip="Loading insurance products..." />
          </div>
        ) : (
          <Row gutter={[18, 18]}>
            {products.map((product) => (
              <Col xs={24} sm={12} lg={8} key={product.id}>
                <Card
                  hoverable
                  className="product-card"
                  style={{ height: '100%' }}
                  cover={
                    <div className="product-hero">
                      <span>{product.provider}</span>
                      <strong>{product.highlight}</strong>
                    </div>
                  }
                >
                  <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                    <div>
                      <Text strong style={{ display: 'block', fontSize: 18, lineHeight: 1.3 }}>
                        {product.name}
                      </Text>
                      <Space wrap style={{ marginTop: 10 }}>
                        <Tag color={getTypeColor(product.type)}>{product.type}</Tag>
                        <Tag icon={<StarOutlined />}>{product.rating}</Tag>
                      </Space>
                    </div>

                    <Paragraph className="muted" style={{ minHeight: 48, marginBottom: 0 }}>
                      {product.description}
                    </Paragraph>

                    <div className="price-line">
                      <DollarOutlined /> {product.price}
                    </div>

                    <div>
                      <Text strong>Coverage signals</Text>
                      <div style={{ marginTop: 8 }}>
                        {product.coverage.map((item) => (
                          <Tag key={item} style={{ marginBottom: 6 }}>
                            {item}
                          </Tag>
                        ))}
                      </div>
                    </div>

                    <Button
                      type="primary"
                      block
                      icon={<FileTextOutlined />}
                      onClick={() => {
                        window.open(product.website, '_blank', 'noopener,noreferrer');
                      }}
                    >
                      Open insurer site
                    </Button>
                  </Space>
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
