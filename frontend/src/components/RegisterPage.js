import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Box, TextField, Button, Typography, Alert } from '@mui/material';
import { io } from 'socket.io-client';  // ✅ Socket.IO import

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    worker_id: '',
    password: '',
    name: '',
    dob: '',
    health_condition: '',
    work_environment: '',
    email: '',
    phone_number: ''
  });

  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const socketRef = useRef(null); // ✅ socket.io ref

  useEffect(() => {
    // ✅ Connect to Flask-SocketIO server (matching namespace)
    socketRef.current = io('http://localhost:5000/worker');

    socketRef.current.on('connect', () => {
      console.log('✅ Connected to WebSocket (Socket.IO)');
    });

    socketRef.current.on('connect_error', (err) => {
      console.error('❌ WebSocket connect error:', err);
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const calculateAge = (dob) => {
    const today = new Date();
    const birthDate = new Date(dob);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    setError('');

    try {
      const age = calculateAge(formData.dob);
      if (isNaN(age) || age <= 0 || age > 100) {
        setError('❌ Please enter a valid date of birth.');
        setLoading(false);
        return;
      }

      const payload = {
        ...formData,
        age: parseInt(age)
      };
      delete payload.dob;

      console.log("📦 Payload sent to backend:", payload);

      const response = await axios.post('http://localhost:5000/register', payload);

      if (response.status === 200 && response.data.message === 'Registration successful') {
        setSuccess('✅ Registration successful! You can now log in.');

        if (socketRef.current && socketRef.current.connected) {
          socketRef.current.emit('new_registration', {
            worker_id: formData.worker_id,
            name: formData.name,
            email: formData.email
          });
          console.log("📡 Sent registration event via WebSocket");
        }

        setFormData({
          worker_id: '',
          password: '',
          name: '',
          dob: '',
          health_condition: '',
          work_environment: '',
          email: '',
          phone_number: ''
        });
      } else {
        setError(response.data.message || '❌ Registration failed. Try again.');
      }
    } catch (err) {
      console.error('❌ Registration Error:', err);
      setError('❌ Server error. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 500, mx: 'auto', mt: 6, p: 4, boxShadow: 3, borderRadius: 3, backgroundColor: '#F7F9FC' }}>
      <Typography variant="h4" gutterBottom sx={{ textAlign: 'center', fontWeight: 600 }}>
        Worker Registration
      </Typography>

      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <form onSubmit={handleSubmit}>
        <TextField label="Worker ID" name="worker_id" value={formData.worker_id} onChange={handleChange} fullWidth margin="normal" required />
        <TextField label="Password" type="password" name="password" value={formData.password} onChange={handleChange} fullWidth margin="normal" required />
        <TextField label="Name" name="name" value={formData.name} onChange={handleChange} fullWidth margin="normal" required />
        <TextField label="Date of Birth" name="dob" type="date" value={formData.dob} onChange={handleChange} fullWidth margin="normal" InputLabelProps={{ shrink: true }} required />
        <TextField label="Health Condition" name="health_condition" value={formData.health_condition} onChange={handleChange} fullWidth margin="normal" required />
        <TextField label="Work Environment" name="work_environment" value={formData.work_environment} onChange={handleChange} fullWidth margin="normal" required />
        <TextField label="Email" type="email" name="email" value={formData.email} onChange={handleChange} fullWidth margin="normal" required />
        <TextField label="Phone Number" name="phone_number" value={formData.phone_number} onChange={handleChange} fullWidth margin="normal" required />

        <Button type="submit" variant="contained" color="primary" fullWidth sx={{ mt: 3 }} disabled={loading}>
          {loading ? 'Registering...' : 'Register'}
        </Button>
      </form>
    </Box>
  );
};

export default RegisterPage;
