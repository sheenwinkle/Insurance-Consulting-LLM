import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, Card, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { providerLogin } from '../services/providerAuth';

const ProviderLogin = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const result = await providerLogin(values.username, values.password);
      if (result.success) {
        message.success('Login successful!');
        navigate('/provider-dashboard');
      } else {
        message.error(result.error?.message || 'Login failed');
      }
    } catch (error) {
      message.error(error.response?.data?.error?.message || 'Login failed, please check network connection');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      padding: '16px',
      background: 'linear-gradient(135deg, #3B82F6 0%, #06B6D4 100%)'
    }}>
      <Card
        style={{
          width: '100%',
          maxWidth: 400,
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
        }}
        title={
          <div style={{ textAlign: 'center', fontSize: 'clamp(20px, 4vw, 24px)', fontWeight: 'bold' }}>
            Insurance Provider Login
          </div>
        }
      >
        <Form
          name="provider-login"
          onFinish={onFinish}
          autoComplete="off"
          size="large"
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: 'Please enter username!' }]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="Username"
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: 'Please enter password!' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="Password"
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
            >
              Login
            </Button>
          </Form.Item>

          <div style={{ textAlign: 'center' }}>
            Don&apos;t have an account? <Link to="/provider-register">Register now</Link>
          </div>

          <div style={{ marginTop: 16, textAlign: 'center' }}>
            <Link to="/login">
              <Button type="link" style={{ fontSize: 'clamp(12px, 2vw, 14px)' }}>
                ← Back to User Login
              </Button>
            </Link>
          </div>

          <div style={{ marginTop: 16, padding: 12, background: '#f0f0f0', borderRadius: 4 }}>
            <div style={{ fontSize: 12, color: '#666' }}>
              Test Account:<br />
              Username: demo provider<br />
              Password: 123456
            </div>
          </div>
        </Form>
      </Card>
    </div>
  );
};

export default ProviderLogin;
