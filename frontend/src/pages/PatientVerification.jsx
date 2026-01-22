import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, message, Spin } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import axios from 'axios';
import { getMedicalToken } from '../services/auth';

const { Title, Paragraph } = Typography;

const PatientVerification = () => {
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(null);

  const onFinish = async (values) => {
    setLoading(true);
    setSummary(null);
    try {
      const token = getMedicalToken();
      const response = await axios.post(
        '/api/medical/verify-insurance',
        { insuranceName: values.insuranceName },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.data.success) {
        setSummary(response.data.data.summary);
        message.success('Insurance information query successful!');
      } else {
        message.error(response.data.error?.message || 'Query failed');
      }
    } catch (error) {
      message.error(error.response?.data?.error?.message || 'Query failed, please check network connection');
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
      background: 'linear-gradient(135deg, #6A82FB 0%, #FC5C7D 100%)' // Blue-pink gradient
    }}>
      <Card
        style={{
          width: '100%',
          maxWidth: 800,
          boxShadow: '0 4px 8px rgba(0, 0, 0, 0.2)',
          borderRadius: 8,
          textAlign: 'center'
        }}
        title={
          <Title level={2} style={{ color: '#333', fontSize: 'clamp(20px, 4vw, 24px)' }}>Patient Insurance Verification</Title>
        }
      >
        <Paragraph style={{ fontSize: 'clamp(14px, 2vw, 16px)', color: '#555', marginBottom: 30 }}>
          Please enter the patient&apos;s insurance plan name. The system will provide you with a professional summary.
        </Paragraph>
        <Form
          name="verify_insurance"
          onFinish={onFinish}
          autoComplete="off"
          size="large"
        >
          <Form.Item
            name="insuranceName"
            rules={[{ required: true, message: 'Please enter insurance plan name!' }]}
          >
            <Input
              prefix={<SearchOutlined />}
              placeholder="e.g., Bupa Gold Complete Hospital"
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
              icon={<SearchOutlined />}
            >
              Query Insurance Information
            </Button>
          </Form.Item>
        </Form>

        {loading && <Spin size="large" tip="Querying insurance information..." style={{ marginTop: 20 }} />}

        {summary && (
          <Card style={{ marginTop: 20, textAlign: 'left', whiteSpace: 'pre-wrap' }}>
            <Title level={4}>Query Result:</Title>
            <Paragraph>{summary}</Paragraph>
          </Card>
        )}
      </Card>
    </div>
  );
};

export default PatientVerification;
