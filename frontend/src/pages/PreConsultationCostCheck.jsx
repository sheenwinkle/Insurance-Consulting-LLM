import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, message, Spin } from 'antd';
import { DollarOutlined } from '@ant-design/icons';
import axios from 'axios';
import { getMedicalToken } from '../services/auth';

const { Title, Paragraph } = Typography;
const { TextArea } = Input;

const PreConsultationCostCheck = () => {
  const [loading, setLoading] = useState(false);
  const [costEstimate, setCostEstimate] = useState(null);

  const onFinish = async (values) => {
    setLoading(true);
    setCostEstimate(null);
    try {
      const token = getMedicalToken();
      const response = await axios.post(
        '/api/medical/check-cost',
        {
          insuranceName: values.insuranceName,
          medicalServices: values.medicalServices
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.data.success) {
        setCostEstimate(response.data.data.costEstimate);
        message.success('Cost estimation successful!');
      } else {
        message.error(response.data.error?.message || 'Estimation failed');
      }
    } catch (error) {
      message.error(error.response?.data?.error?.message || 'Estimation failed, please check network connection');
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
      background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)' // Gold-orange gradient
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
          <Title level={2} style={{ color: '#333', fontSize: 'clamp(20px, 4vw, 24px)' }}>Pre-Consultation Cost Check</Title>
        }
      >
        <Paragraph style={{ fontSize: 'clamp(14px, 2vw, 16px)', color: '#555', marginBottom: 30 }}>
          Please enter the patient&apos;s insurance plan name and planned medical services. The system will estimate the costs for you.
        </Paragraph>
        <Form
          name="check_cost"
          onFinish={onFinish}
          autoComplete="off"
          size="large"
        >
          <Form.Item
            name="insuranceName"
            rules={[{ required: true, message: 'Please enter insurance plan name!' }]}
          >
            <Input
              prefix={<DollarOutlined />}
              placeholder="e.g., Medibank Gold Complete Hospital"
            />
          </Form.Item>

          <Form.Item
            name="medicalServices"
            rules={[{ required: true, message: 'Please enter medical service description!' }]}
          >
            <TextArea
              rows={4}
              placeholder="e.g., GP consultation, plus a blood test, and one specialist follow-up"
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
              icon={<DollarOutlined />}
            >
              Estimate Cost
            </Button>
          </Form.Item>
        </Form>

        {loading && <Spin size="large" tip="Estimating costs..." style={{ marginTop: 20 }} />}

        {costEstimate && (
          <Card style={{ marginTop: 20, textAlign: 'left', whiteSpace: 'pre-wrap' }}>
            <Title level={4}>Estimation Result:</Title>
            <Paragraph>{costEstimate}</Paragraph>
          </Card>
        )}
      </Card>
    </div>
  );
};

export default PreConsultationCostCheck;
