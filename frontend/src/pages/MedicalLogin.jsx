import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, message } from 'antd';
import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { medicalLogin } from '../services/auth';
import AuthShell from '../components/AuthShell';

const MedicalLogin = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const result = await medicalLogin(values.username, values.password);
      if (result.success) {
        message.success('Signed in');
        navigate('/medical-dashboard');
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
    <AuthShell title="Medical portal" subtitle="Check patient cover and estimate pre-consultation cost ranges.">
      <Form name="medical-login" onFinish={onFinish} autoComplete="off" size="large" layout="vertical">
        <Form.Item
          label="Username"
          name="username"
          rules={[{ required: true, message: 'Please enter username' }]}
        >
          <Input prefix={<UserOutlined />} placeholder="Medical staff username" />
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
          Need access? <Link to="/medical-register">Create medical account</Link>
        </div>
        <div style={{ marginTop: 12, textAlign: 'center' }}>
          <Link to="/login">Return to user sign in</Link>
        </div>
      </Form>
    </AuthShell>
  );
};

export default MedicalLogin;
