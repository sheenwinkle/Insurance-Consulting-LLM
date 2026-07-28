import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, message } from 'antd';
import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { providerLogin } from '../services/providerAuth';
import AuthShell from '../components/AuthShell';

const ProviderLogin = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const result = await providerLogin(values.username, values.password);
      if (result.success) {
        message.success('Signed in');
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
    <AuthShell title="Provider portal" subtitle="Manage product details and review recommendation activity.">
      <Form name="provider-login" onFinish={onFinish} autoComplete="off" size="large" layout="vertical">
        <Form.Item
          label="Username"
          name="username"
          rules={[{ required: true, message: 'Please enter username' }]}
        >
          <Input prefix={<UserOutlined />} placeholder="Provider username" />
        </Form.Item>

        <Form.Item
          label="Password"
          name="password"
          rules={[{ required: true, message: 'Please enter password' }]}
        >
          <Input.Password prefix={<LockOutlined />} placeholder="Password" />
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} block>
            Sign in
          </Button>
        </Form.Item>

        <div style={{ textAlign: 'center' }}>
          Need access? <Link to="/provider-register">Create provider account</Link>
        </div>
        <div style={{ marginTop: 12, textAlign: 'center' }}>
          <Link to="/login">Return to user sign in</Link>
        </div>
      </Form>
    </AuthShell>
  );
};

export default ProviderLogin;
