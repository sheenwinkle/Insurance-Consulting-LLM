import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Layout,
  Card,
  Form,
  Input,
  InputNumber,
  Switch,
  Button,
  Typography,
  Space,
  message,
  Divider,
  Tag,
  Spin,
  Modal,
  List,
  Row,
  Col,
  Select,
  Alert,
  Avatar // Added Avatar component
} from 'antd';
import {
  UserOutlined,
  DollarOutlined,
  SafetyOutlined,
  HeartOutlined,
  EyeOutlined,
  MedicineBoxOutlined,
  TeamOutlined,
  ArrowLeftOutlined,
  RocketOutlined,
  CheckCircleOutlined,
  UploadOutlined // Added UploadOutlined
} from '@ant-design/icons';
import { getUserProfile, updateUserProfile, quickRecommend, uploadAvatar } from '../services/api'; // Added uploadAvatar

const { Header, Content } = Layout;
const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;
const { Option } = Select;

// User type options
const USER_TYPES = [
  { value: 'international_student', label: 'International Student', icon: '🎓', color: '#1890ff' },
  { value: 'local_student', label: 'Local Student', icon: '📚', color: '#52c41a' },
  { value: 'skilled_migrant', label: 'Skilled Migrant', icon: '💼', color: '#722ed1' },
  { value: 'permanent_resident', label: 'Permanent Resident', icon: '🏠', color: '#fa8c16' },
  { value: 'chronic_patient', label: 'Chronic Patient', icon: '💊', color: '#eb2f96' },
  { value: 'temporary_visa', label: 'Temporary Visa Holder', icon: '📋', color: '#13c2c2' },
  { value: 'short_term_visitor', label: 'Short-term Visitor', icon: '✈️', color: '#faad14' },
  { value: 'medical_provider', label: 'Medical Provider', icon: '⚕️', color: '#2f54eb' },
  { value: 'insurance_company', label: 'Insurance Company', icon: '🏢', color: '#fa541c' },
  { value: 'corporate_hr', label: 'Corporate HR', icon: '👥', color: '#a0d911' }
];

const Profile = () => {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [recommending, setRecommending] = useState(false);
  const [recommendModal, setRecommendModal] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const [avatarUrl, setAvatarUrl] = useState(null); // New state for avatar URL
  const [selectedFile, setSelectedFile] = useState(null); // New state for selected file
  const [uploading, setUploading] = useState(false); // New state for upload status

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await getUserProfile();
      if (response.success && response.data) {
        form.setFieldsValue({
          user_type: response.data.user_type,
          age: response.data.age,
          occupation: response.data.occupation,
          monthly_budget: response.data.monthly_budget,
          is_student: response.data.is_student === 1,
          is_family: response.data.is_family === 1,
          need_hospital: response.data.need_hospital === 1,
          need_dental: response.data.need_dental === 1,
          need_optical: response.data.need_optical === 1,
          need_physio: response.data.need_physio === 1,
          need_extras: response.data.need_extras === 1,
          health_conditions: response.data.health_conditions,
          notes: response.data.notes
        });
        if (response.data.avatar_url) { // Set avatar URL if available
          setAvatarUrl(response.data.avatar_url);
        }
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      message.error('Failed to load profile information');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (values) => {
    try {
      setSaving(true);
      const response = await updateUserProfile(values);
      if (response.success) {
        message.success(response.message || 'Saved successfully');
      }
    } catch (error) {
      console.error('Failed to save profile:', error);
      message.error('Failed to save, please try again');
    } finally {
      setSaving(false);
    }
  };

  // New handler for file input change
  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  // New handler for avatar upload
  const handleUploadAvatar = async () => {
    if (!selectedFile) {
      message.warning('Please select an image file first.');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('avatar', selectedFile); // 'avatar' must match the field name in backend multer config

      const response = await uploadAvatar(formData);
      if (response.success && response.data && response.data.avatarUrl) {
        message.success('Avatar uploaded successfully!');
        setAvatarUrl(response.data.avatarUrl); // Update avatar URL in state
        setSelectedFile(null); // Clear selected file
      } else {
        message.error(response.message || 'Avatar upload failed, please try again.');
      }
    } catch (error) {
      console.error('Avatar upload error:', error);
      message.error('Avatar upload failed, please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleQuickRecommend = async () => {
    try {
      setRecommending(true);
      const response = await quickRecommend();
      
      if (response.success) {
        if (response.data.recommendations && response.data.recommendations.length > 0) {
          setRecommendations(response.data.recommendations);
          setRecommendModal(true);
          message.success('Recommendations generated successfully!');
        } else {
          message.warning(response.data.message || 'No suitable recommendations found');
        }
      }
    } catch (error) {
      console.error('Quick recommend error:', error);
      if (error.response?.status === 400) {
        message.error('Please complete your profile information first');
      } else {
        message.error('Recommendation failed, please try again');
      }
    } finally {
      setRecommending(false);
    }
  };

  const renderCoverageTag = (coverage) => {
    const tags = [];
    if (coverage.hospital) tags.push({ icon: <SafetyOutlined />, label: 'Hospital', color: '#1890ff' });
    if (coverage.dental) tags.push({ icon: <HeartOutlined />, label: 'Dental', color: '#52c41a' });
    if (coverage.optical) tags.push({ icon: <EyeOutlined />, label: 'Optical', color: '#722ed1' });
    if (coverage.physio) tags.push({ icon: <MedicineBoxOutlined />, label: 'Physiotherapy', color: '#fa8c16' });
    if (coverage.extras) tags.push({ icon: <TeamOutlined />, label: 'Extras', color: '#eb2f96' });
    
    return (
      <Space size="small" wrap>
        {tags.map((tag, index) => (
          <Tag key={index} icon={tag.icon} color={tag.color}>
            {tag.label}
          </Tag>
        ))}
      </Space>
    );
  };

  return (
    <Layout style={{ minHeight: '100vh', background: '#f0f2f5' }}>
      <Header
        style={{
          background: '#fff',
          padding: '0 clamp(12px, 2vw, 24px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #f0f0f0',
          flexWrap: 'wrap',
          gap: '8px'
        }}
      >
        <Title level={3} style={{ margin: 0, fontSize: 'clamp(18px, 3vw, 24px)' }}>
          <UserOutlined style={{ marginRight: 8, color: '#1890ff' }} />
          Profile Management
        </Title>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/chat')}>
          Back to Chat
        </Button>
      </Header>

      <Content style={{ padding: 24 }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '100px 0' }}>
            <Spin size="large" />
          </div>
        ) : (
          <Row gutter={24}>
            <Col xs={24} lg={16}>
              <Card title="Complete Your Profile" extra={
                <Button
                  type="primary"
                  icon={<RocketOutlined />}
                  onClick={handleQuickRecommend}
                  loading={recommending}
                  size="large"
                  style={{ fontSize: 'clamp(12px, 1.5vw, 14px)' }}
                >
                  Quick Recommend
                </Button>
              }>
                <Form
                  form={form}
                  layout="vertical"
                  onFinish={handleSave}
                  initialValues={{
                    need_hospital: true,
                    need_dental: false,
                    need_optical: false,
                    need_physio: false,
                    need_extras: false,
                    is_student: false,
                    is_family: false
                  }}
                >
                  <Alert
                    message="User Type is Key for Recommendations"
                    description="Please select the user type that best matches your situation. The system will provide targeted insurance recommendations based on different types."
                    type="info"
                    showIcon
                    style={{ marginBottom: 24 }}
                  />

                  <Title level={5}>User Type</Title>
                  <Form.Item
                    label="Select Your User Type"
                    name="user_type"
                    rules={[{ required: true, message: 'Please select user type' }]}
                    extra="User type will affect recommended insurance product types"
                  >
                    <Select
                      placeholder="Select the user type that best matches you"
                      size="large"
                      showSearch
                      optionFilterProp="children"
                    >
                      {USER_TYPES.map(type => (
                        <Option key={type.value} value={type.value}>
                          <Space>
                            <span style={{ fontSize: 18 }}>{type.icon}</span>
                            <Text strong style={{ color: type.color }}>{type.label}</Text>
                          </Space>
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  <Divider />

                  <Title level={5}>Basic Information</Title>
                  <Row gutter={16}>
                    <Col xs={24} sm={12}>
                      <Form.Item
                        label="Age"
                        name="age"
                        rules={[{ required: true, message: 'Please enter age' }]}
                      >
                        <InputNumber
                          style={{ width: '100%' }}
                          min={0}
                          max={120}
                          placeholder="Enter age"
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12}>
                      <Form.Item label="Occupation" name="occupation">
                        <Input placeholder="e.g., Student, Engineer" />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Form.Item
                    label="Monthly Budget (AUD)"
                    name="monthly_budget"
                    rules={[{ required: true, message: 'Please enter budget' }]}
                  >
                    <InputNumber
                      style={{ width: '100%' }}
                      min={0}
                      prefix={<DollarOutlined />}
                      placeholder="e.g., 100"
                    />
                  </Form.Item>

                  <Divider />

                  <Title level={5}>Identity Information</Title>
                  <Row gutter={16}>
                    <Col xs={24} sm={12}>
                      <Form.Item label="Student Status" name="is_student" valuePropName="checked">
                        <Switch checkedChildren="Yes" unCheckedChildren="No" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12}>
                      <Form.Item label="Family Plan" name="is_family" valuePropName="checked">
                        <Switch checkedChildren="Yes" unCheckedChildren="No" />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Divider />

                  <Title level={5}>Coverage Needs</Title>
                  <Row gutter={[16, 16]}>
                    <Col xs={24} sm={12} md={8}>
                      <Form.Item label="Hospital Cover" name="need_hospital" valuePropName="checked">
                        <Switch
                          checkedChildren={<SafetyOutlined />}
                          unCheckedChildren="No"
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12} md={8}>
                      <Form.Item label="Dental Cover" name="need_dental" valuePropName="checked">
                        <Switch
                          checkedChildren={<HeartOutlined />}
                          unCheckedChildren="No"
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12} md={8}>
                      <Form.Item label="Optical Cover" name="need_optical" valuePropName="checked">
                        <Switch
                          checkedChildren={<EyeOutlined />}
                          unCheckedChildren="No"
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12} md={8}>
                      <Form.Item label="Physiotherapy" name="need_physio" valuePropName="checked">
                        <Switch
                          checkedChildren={<MedicineBoxOutlined />}
                          unCheckedChildren="No"
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12} md={8}>
                      <Form.Item label="Extras" name="need_extras" valuePropName="checked">
                        <Switch
                          checkedChildren={<TeamOutlined />}
                          unCheckedChildren="No"
                        />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Divider />

                  <Title level={5}>Other Information</Title>
                  <Form.Item label="Health Conditions" name="health_conditions">
                    <TextArea rows={3} placeholder="Please fill in if you have special health needs" />
                  </Form.Item>

                  <Form.Item label="Notes" name="notes">
                    <TextArea rows={3} placeholder="Other information to note" />
                  </Form.Item>

                  <Form.Item>
                    <Space>
                      <Button type="primary" htmlType="submit" loading={saving} size="large">
                        Save Profile
                      </Button>
                      <Button onClick={() => form.resetFields()}>Reset</Button>
                    </Space>
                  </Form.Item>
                </Form>
              </Card>
            </Col>

            <Col xs={24} lg={8}>
              {/* Avatar Upload Card */}
              <Card title="My Avatar" style={{ marginBottom: 16 }}>
                <div style={{ textAlign: 'center', marginBottom: 16 }}>
                  <Avatar size={128} src={avatarUrl || 'https://via.placeholder.com/128?text=No+Avatar'} icon={<UserOutlined />} />
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  id="avatar-upload-input"
                  style={{ display: 'none' }}
                />
                <Space direction="vertical" style={{ width: '100%', alignItems: 'center' }} size="middle">
                  <Button
                    onClick={() => document.getElementById('avatar-upload-input').click()}
                    icon={<UploadOutlined />}
                  >
                    Select Image
                  </Button>
                  {selectedFile && (
                    <div style={{ textAlign: 'center', padding: '8px', background: '#f0f2f5', borderRadius: 4, width: '100%' }}>
                      <Text type="secondary">{selectedFile.name}</Text>
                    </div>
                  )}
                  <Button
                    type="primary"
                    onClick={handleUploadAvatar}
                    loading={uploading}
                    disabled={!selectedFile}
                    icon={<UploadOutlined />}
                  >
                    {uploading ? 'Uploading...' : 'Upload Avatar'}
                  </Button>
                </Space>
              </Card>

              <Card title="Instructions" style={{ marginBottom: 16 }}>
                <Paragraph>
                  <Text strong>1. Select User Type</Text>
                  <br />
                  Choose the user type that best matches you. This is key for recommendations.
                </Paragraph>
                <Paragraph>
                  <Text strong>2. Fill in Personal Info</Text>
                  <br />
                  Complete key information like age and budget to help us recommend suitable products.
                </Paragraph>
                <Paragraph>
                  <Text strong>3. Select Coverage Needs</Text>
                  <br />
                  Choose needed coverage types based on your actual needs, such as dental, optical, etc.
                </Paragraph>
                <Paragraph>
                  <Text strong>4. Quick Recommend</Text>
                  <br />
                  Click [Quick Recommend] button to automatically generate recommendations based on your info.
                </Paragraph>
              </Card>

              <Card title="User Type Guide" bordered={false} style={{ marginBottom: 16 }}>
                <Space direction="vertical" size="small">
                  <Text><span style={{ fontSize: 16 }}>🎓</span> <strong>Students:</strong> Student discounts</Text>
                  <Text><span style={{ fontSize: 16 }}>💼</span> <strong>Migrants/PR:</strong> Full coverage options</Text>
                  <Text><span style={{ fontSize: 16 }}>💊</span> <strong>Chronic Patients:</strong> Special medical needs</Text>
                  <Text><span style={{ fontSize: 16 }}>✈️</span> <strong>Visitors/Temporary:</strong> Short-term coverage</Text>
                  <Text><span style={{ fontSize: 16 }}>⚕️</span> <strong>Medical Providers:</strong> Professional coverage</Text>
                  <Text><span style={{ fontSize: 16 }}>🏢</span> <strong>Corporate/Institutions:</strong> Group insurance</Text>
                </Space>
              </Card>

              <Card title="Recommendation Benefits" bordered={false}>
                <Space direction="vertical">
                  <Text><CheckCircleOutlined style={{ color: '#52c41a' }} /> Precise matching based on profile</Text>
                  <Text><CheckCircleOutlined style={{ color: '#52c41a' }} /> Automatic student discount calculation</Text>
                  <Text><CheckCircleOutlined style={{ color: '#52c41a' }} /> Multiple plan comparison</Text>
                  <Text><CheckCircleOutlined style={{ color: '#52c41a' }} /> Saved records for easy access</Text>
                </Space>
              </Card>
            </Col>
          </Row>
        )}
      </Content>

      {/* Recommendation Results Modal */}
      <Modal
        title="Recommended Insurance Plans for You"
        open={recommendModal}
        onCancel={() => setRecommendModal(false)}
        footer={[
          <Button key="history" onClick={() => {
            setRecommendModal(false);
            navigate('/recommendations');
          }}>
            View History
          </Button>,
          <Button key="close" type="primary" onClick={() => setRecommendModal(false)}>
            Got it
          </Button>
        ]}
        width={800}
        style={{ maxWidth: '90vw' }}
      >
        <List
          dataSource={recommendations}
          renderItem={(item) => (
            <Card
              style={{ marginBottom: 16 }}
              styles={{ body: { padding: 0 } }}
            >
              {/* Header */}
              <div style={{
                background: item.priority === 1 
                  ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                  : item.priority === 2
                    ? 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'
                    : 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                padding: '16px 20px',
                color: 'white'
              }}>
                <Space align="center" style={{ width: '100%', justifyContent: 'space-between' }}>
                  <div>
                    <Tag color={item.priority === 1 ? 'gold' : item.priority === 2 ? 'silver' : 'default'}>
                      {item.priority === 1 ? 'Top Choice' : item.priority === 2 ? 'Second Choice' : 'Alternative'}
                    </Tag>
                    <Title level={5} style={{ color: 'white', margin: '8px 0 0 0' }}>
                      {item.product.name}
                    </Title>
                    <Text style={{ color: 'rgba(255,255,255,0.9)' }}>
                      {item.product.provider}
                    </Text>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 24, fontWeight: 'bold' }}>
                      ${item.product.actualPremium}
                    </div>
                    <Text style={{ color: 'rgba(255,255,255,0.9)' }}>/month</Text>
                    {item.product.discount && (
                      <div>
                        <Tag color="red" style={{ marginTop: 4 }}>
                          {item.product.discount}
                        </Tag>
                      </div>
                    )}
                  </div>
                </Space>
              </div>

              {/* Content */}
              <div style={{ padding: 20 }}>
                <Paragraph style={{
                  background: '#f0f5ff',
                  padding: 12,
                  borderRadius: 4,
                  marginBottom: 16
                }}>
                  <Text strong style={{ color: '#1890ff' }}>
                    <CheckCircleOutlined /> Recommendation Reason:
                  </Text>
                  <br />
                  {item.reason}
                </Paragraph>

                <div style={{ marginBottom: 12 }}>
                  <Text strong>Coverage:</Text>
                  <div style={{ marginTop: 8 }}>
                    {renderCoverageTag(item.product.coverage)}
                  </div>
                </div>

                {item.product.features && item.product.features.length > 0 && (
                  <div>
                    <Text strong>Product Features:</Text>
                    <ul style={{ marginTop: 8, paddingLeft: 20 }}>
                      {item.product.features.slice(0, 3).map((feature, idx) => (
                        <li key={idx}>
                          <Text type="secondary">{feature}</Text>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </Card>
          )}
        />
      </Modal>
    </Layout>
  );
};

export default Profile;

