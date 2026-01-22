import React, { useState } from 'react';
import { Form, Input, InputNumber, Select, Switch, Button, Card, message, Divider } from 'antd';
import axios from 'axios';
import { getProviderToken } from '../../services/providerAuth';

const { TextArea } = Input;
const { Option } = Select;

const AddProductForm = ({ onSuccess }) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const token = getProviderToken();

      // Convert form data to API required format
      const productData = {
        name: values.name,
        provider: values.provider,
        type: values.type,
        basePremium: values.basePremium,
        minAge: values.minAge,
        maxAge: values.maxAge,
        coverageHospital: values.coverageHospital || false,
        coverageExtras: values.coverageExtras || false,
        coverageDental: values.coverageDental || false,
        coverageOptical: values.coverageOptical || false,
        coveragePhysio: values.coveragePhysio || false,
        excessAmount: values.excessAmount || 0,
        annualLimit: values.annualLimit,
        studentDiscount: values.studentDiscount || 0,
        familyDiscount: values.familyDiscount || 0,
        description: values.description,
        features: values.features ? values.features.split('\n').filter(f => f.trim()) : []
      };

      const response = await axios.post('/api/provider/products', productData, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.data.success) {
        message.success('Insurance product created successfully! Redirecting to product list...');
        form.resetFields();
        // Delay redirect to let user see success message
        setTimeout(() => {
          if (onSuccess) {
            onSuccess();
          }
        }, 1000);
      }
    } catch (error) {
      message.error(error.response?.data?.error?.message || 'Creation failed, please check network connection');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>Add New Insurance Product</h2>
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        initialValues={{
          coverageHospital: true,
          coverageExtras: false,
          coverageDental: false,
          coverageOptical: false,
          coveragePhysio: false,
          excessAmount: 0,
          studentDiscount: 0,
          familyDiscount: 0
        }}
      >
        <Card title="Basic Information" style={{ marginBottom: 16 }}>
          <Form.Item
            label="Product Name"
            name="name"
            rules={[{ required: true, message: 'Please enter product name' }]}
          >
            <Input placeholder="e.g., Basic Medical Insurance Plan" />
          </Form.Item>

          <Form.Item
            label="Insurance Provider"
            name="provider"
            rules={[{ required: true, message: 'Please enter insurance provider name' }]}
          >
            <Input placeholder="e.g., Medibank, Bupa, HCF, etc." />
          </Form.Item>

          <Form.Item
            label="Product Type"
            name="type"
            rules={[{ required: true, message: 'Please select product type' }]}
          >
            <Select placeholder="Please select product type">
              <Option value="Hospital">Hospital (Hospital Cover)</Option>
              <Option value="Extras">Extras (Extras Cover)</Option>
              <Option value="Combined">Combined (Comprehensive Cover)</Option>
            </Select>
          </Form.Item>

          <Form.Item
            label="Base Monthly Premium (AUD)"
            name="basePremium"
            rules={[{ required: true, message: 'Please enter base monthly premium' }]}
          >
            <InputNumber
              min={0}
              step={0.01}
              style={{ width: '100%' }}
              placeholder="e.g., 150.00"
              prefix="$"
            />
          </Form.Item>
        </Card>

        <Card title="Age Restrictions" style={{ marginBottom: 16 }}>
          <Form.Item
            label="Minimum Age"
            name="minAge"
          >
            <InputNumber
              min={0}
              max={120}
              style={{ width: '100%' }}
              placeholder="e.g., 18"
            />
          </Form.Item>

          <Form.Item
            label="Maximum Age"
            name="maxAge"
          >
            <InputNumber
              min={0}
              max={120}
              style={{ width: '100%' }}
              placeholder="e.g., 65"
            />
          </Form.Item>
        </Card>

        <Card title="Coverage" style={{ marginBottom: 16 }}>
          <Form.Item
            label="Hospital Cover"
            name="coverageHospital"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>

          <Form.Item
            label="Extras Cover"
            name="coverageExtras"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>

          <Form.Item
            label="Dental Cover"
            name="coverageDental"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>

          <Form.Item
            label="Optical Cover"
            name="coverageOptical"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>

          <Form.Item
            label="Physiotherapy Cover"
            name="coveragePhysio"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>
        </Card>

        <Card title="Costs & Discounts" style={{ marginBottom: 16 }}>
          <Form.Item
            label="Excess Amount (AUD)"
            name="excessAmount"
          >
            <InputNumber
              min={0}
              step={50}
              style={{ width: '100%' }}
              placeholder="e.g., 500"
              prefix="$"
            />
          </Form.Item>

          <Form.Item
            label="Annual Limit (AUD)"
            name="annualLimit"
          >
            <InputNumber
              min={0}
              step={1000}
              style={{ width: '100%' }}
              placeholder="e.g., 50000"
              prefix="$"
            />
          </Form.Item>

          <Form.Item
            label="Student Discount (%)"
            name="studentDiscount"
          >
            <InputNumber
              min={0}
              max={100}
              step={5}
              style={{ width: '100%' }}
              placeholder="e.g., 10"
              suffix="%"
            />
          </Form.Item>

          <Form.Item
            label="Family Discount (%)"
            name="familyDiscount"
          >
            <InputNumber
              min={0}
              max={100}
              step={5}
              style={{ width: '100%' }}
              placeholder="e.g., 15"
              suffix="%"
            />
          </Form.Item>
        </Card>

        <Card title="Product Description" style={{ marginBottom: 16 }}>
          <Form.Item
            label="Product Description"
            name="description"
          >
            <TextArea
              rows={4}
              placeholder="Please enter detailed product description..."
            />
          </Form.Item>

          <Form.Item
            label="Product Features (one per line)"
            name="features"
            tooltip="Enter one product feature per line, system will automatically convert to list"
          >
            <TextArea
              rows={6}
              placeholder={'e.g.,\nFull coverage for private hospital treatment\nNo waiting period\nIncludes ambulance service\n24/7 customer support'}
            />
          </Form.Item>
        </Card>

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} size="large" block>
            Submit and Create Product
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
};

export default AddProductForm;
