import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, message } from 'antd';
import { LockOutlined, MailOutlined, UserOutlined } from '@ant-design/icons';
import { register } from '../services/auth';
import AuthShell from '../components/AuthShell';

const Register = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const result = await register(values.username, values.password, values.email);
      if (result.success) {
        message.success('Account created');
        navigate('/chat');
      } else {
        message.error(result.error?.message || 'Registration failed');
      }
    } catch (error) {
      message.error(error.response?.data?.error?.message || 'Registration failed, please check network connection');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Create account" subtitle="Set up a private workspace for profiles and saved consultations.">
      <Form name="register" onFinish={onFinish} autoComplete="off" size="large" layout="vertical">
        <Form.Item
          label="Username"
          name="username"
          rules={[
            { required: true, message: 'Please enter username' },
            { min: 3, message: 'Username must be at least 3 characters' }
          ]}
        >
          <Input prefix={<UserOutlined />} placeholder="Choose a username" />
        </Form.Item>

        <Form.Item
          label="Email"
          name="email"
          rules={[{ type: 'email', message: 'Please enter a valid email address' }]}
        >
          <Input prefix={<MailOutlined />} placeholder="Email, optional" />
        </Form.Item>

        <Form.Item
          label="Password"
          name="password"
          rules={[
            { required: true, message: 'Please enter password' },
            { min: 6, message: 'Password must be at least 6 characters' }
          ]}
        >
          <Input.Password prefix={<LockOutlined />} placeholder="Create a password" />
        </Form.Item>

        <Form.Item
          label="Confirm password"
          name="confirmPassword"
          dependencies={['password']}
          rules={[
            { required: true, message: 'Please confirm password' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('password') === value) {
                  return Promise.resolve();
                }
                return Promise.reject(new Error('Passwords do not match'));
              }
            })
          ]}
        >
          <Input.Password prefix={<LockOutlined />} placeholder="Repeat your password" />
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} block>
            Create account
          </Button>
        </Form.Item>

        <div style={{ textAlign: 'center' }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </Form>
    </AuthShell>
  );
};

export default Register;
