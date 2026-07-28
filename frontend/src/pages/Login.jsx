import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, Divider, message } from 'antd';
import { BankOutlined, LockOutlined, MedicineBoxOutlined, UserOutlined } from '@ant-design/icons';
import { login } from '../services/auth';
import AuthShell from '../components/AuthShell';

const Login = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const result = await login(values.username, values.password);
      if (result.success) {
        message.success('Signed in');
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
    <AuthShell title="Sign in" subtitle="Continue to your health cover workspace.">
      <Form name="login" onFinish={onFinish} autoComplete="off" size="large" layout="vertical">
        <Form.Item
          label="Username"
          name="username"
          rules={[{ required: true, message: 'Please enter username' }]}
        >
          <Input prefix={<UserOutlined />} placeholder="Enter your username" />
        </Form.Item>

        <Form.Item
          label="Password"
          name="password"
          rules={[{ required: true, message: 'Please enter password' }]}
        >
          <Input.Password prefix={<LockOutlined />} placeholder="Enter your password" />
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} block>
            Sign in
          </Button>
        </Form.Item>

        <div style={{ textAlign: 'center' }}>
          New here? <Link to="/register">Create an account</Link>
        </div>

        <Divider plain>Professional access</Divider>
        <div className="portal-links">
          <Link to="/provider-login">
            <Button block icon={<BankOutlined />}>
              Provider
            </Button>
          </Link>
          <Link to="/medical-login">
            <Button block icon={<MedicineBoxOutlined />}>
              Medical
            </Button>
          </Link>
        </div>
      </Form>
    </AuthShell>
  );
};

export default Login;
