import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, Card, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { login } from '../services/auth';

const Login = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const result = await login(values.username, values.password);
      if (result.success) {
        message.success('Login successful!');
        navigate('/chat');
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
          maxWidth: 450,
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
        }}
        title={
          <div style={{ 
            textAlign: 'center', 
            fontSize: 'clamp(18px, 4vw, 22px)', 
            fontWeight: 'bold',
            lineHeight: 1.4,
            padding: '0 8px',
            wordBreak: 'break-word'
          }}>
            Australian Health Insurance AI
          </div>
        }
      >
        <Form
          name="login"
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
            Don&apos;t have an account? <Link to="/register">Register now</Link>
          </div>

          <div style={{ marginTop: 16, textAlign: 'center' }}>
            <Link to="/provider-login">
              <Button type="link" style={{ fontSize: 'clamp(12px, 2vw, 14px)' }}>
                Provider Portal →
              </Button>
            </Link>
          </div>

          <div style={{ marginTop: 16, textAlign: 'center' }}>
            <Link to="/medical-login">
              <Button type="link" style={{ fontSize: 'clamp(12px, 2vw, 14px)' }}>
                Medical Portal →
              </Button>
            </Link>
          </div>

          <div style={{ marginTop: 16, padding: 12, background: '#f0f0f0', borderRadius: 4 }}>
            <div style={{ fontSize: 12, color: '#666' }}>
              Test Account:<br />
              Username: demo<br />
              Password: 123456
            </div>
          </div>
        </Form>
      </Card>
    </div>
  );
};

export default Login;
