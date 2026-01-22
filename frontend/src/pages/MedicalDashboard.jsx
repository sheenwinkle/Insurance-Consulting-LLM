import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout, Card, Button, Typography, Space, message } from 'antd';
import { SolutionOutlined, DollarOutlined, LogoutOutlined, UserOutlined } from '@ant-design/icons';
import { medicalLogout, getCurrentMedicalStaff } from '../services/auth';

const { Header, Content } = Layout;
const { Title, Paragraph } = Typography;

const MedicalDashboard = () => {
  const navigate = useNavigate();
  const medicalStaff = getCurrentMedicalStaff();

  const handleLogout = () => {
    medicalLogout();
    message.success('Logged out successfully');
    navigate('/medical-login');
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{
        background: '#4CAF50',
        padding: '0 clamp(12px, 2vw, 24px)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '8px'
      }}>
        <div style={{ color: 'white', fontSize: 'clamp(16px, 2.5vw, 20px)', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          Medical Staff Dashboard
        </div>
        <div style={{ color: 'white', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <UserOutlined />
            <span style={{ fontSize: 'clamp(12px, 1.5vw, 14px)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '200px' }}>
              {medicalStaff?.username || 'Medical Staff'}
            </span>
            {medicalStaff?.organization && (
              <span style={{ opacity: 0.8, fontSize: 'clamp(12px, 1.5vw, 14px)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '150px' }}>
                ({medicalStaff.organization})
              </span>
            )}
          </div>
          <Button
            type="default"
            icon={<LogoutOutlined />}
            onClick={handleLogout}
            style={{
              background: 'transparent',
              color: 'white',
              borderColor: 'white',
              fontSize: 'clamp(12px, 1.5vw, 14px)'
            }}
          >
            Logout
          </Button>
        </div>
      </Header>

      <Content style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '16px',
        background: 'linear-gradient(135deg, #4CAF50 0%, #8BC34A 100%)'
      }}>
        <Card
          style={{
            width: '100%',
            maxWidth: 600,
            boxShadow: '0 4px 8px rgba(0, 0, 0, 0.2)',
            borderRadius: 8,
            textAlign: 'center'
          }}
          title={
            <Title level={2} style={{ color: '#333', fontSize: 'clamp(20px, 4vw, 24px)' }}>Welcome Back!</Title>
          }
        >
          <Paragraph style={{ fontSize: 'clamp(14px, 2vw, 16px)', color: '#555', marginBottom: 30 }}>
            Welcome back, medical professional! Please select the action you want to perform.
          </Paragraph>
          <Space direction="vertical" size="large" style={{ width: '100%' }}>
            <Button
              type="primary"
              size="large"
              icon={<SolutionOutlined />}
              onClick={() => navigate('/medical/verify-insurance')}
              style={{
                height: 60,
                fontSize: 'clamp(16px, 2.5vw, 18px)',
                fontWeight: 'bold',
                backgroundColor: '#1890ff',
                borderColor: '#1890ff',
                boxShadow: '0 2px 0 rgba(0, 0, 0, 0.043)'
              }}
              block
            >
              Patient Insurance Verification
            </Button>
            <Button
              type="default"
              size="large"
              icon={<DollarOutlined />}
              onClick={() => navigate('/medical/check-cost')}
              style={{
                height: 60,
                fontSize: 'clamp(16px, 2.5vw, 18px)',
                fontWeight: 'bold',
                color: '#1890ff',
                borderColor: '#1890ff',
                boxShadow: '0 2px 0 rgba(0, 0, 0, 0.043)'
              }}
              block
            >
              Pre-Consultation Cost Check
            </Button>
          </Space>
        </Card>
      </Content>
    </Layout>
  );
};

export default MedicalDashboard;
