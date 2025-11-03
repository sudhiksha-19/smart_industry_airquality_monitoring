import { useEffect, useState, useRef } from 'react';
import {
  Typography,
  Box,
  Chip,
  Stack,
  Divider,
  Card,
  CardContent,
  Avatar,
  Grid, // ✅ Add this
} from '@mui/material';

import { motion } from 'framer-motion';
import { io } from 'socket.io-client';
import { toast } from 'react-toastify';
import PersonIcon from '@mui/icons-material/Person';

const getColor = (risk) => {
  switch (risk) {
    case 'Critical': return '#d32f2f';
    case 'High': return '#f57c00';
    case 'Moderate': return '#1976d2';
    case 'Low': return '#388e3c';
    default: return '#616161';
  }
};

const getBgColor = (risk) => {
  switch (risk) {
    case 'Critical': return '#ffebee';
    case 'High': return '#fff3e0';
    case 'Moderate': return '#e3f2fd';
    case 'Low': return '#e8f5e9';
    default: return '#eeeeee';
  }
};

const THRESHOLDS = {
  co: 35,
  pm25: 20,
  voc: 0.3,
};

const isUnsafe = (data) => {
  const { co = 0, pm = 0, voc = 0 } = data;
  return co > THRESHOLDS.co || pm > THRESHOLDS.pm25 || voc > THRESHOLDS.voc;
};

const LiveAlertsAllWorkers = () => {
  const [alertsByWorker, setAlertsByWorker] = useState({});

  useEffect(() => {
    const socket = io('http://10.191.101.148:5000/worker', {
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      console.log('✅ Connected to Socket.IO (worker)');
    });

    socket.on('alert', (data) => {
      if (!data.user_id || !data.sensor_data) return;
      const { user_id, user_name, risk_level, sensor_data } = data;

      setAlertsByWorker((prev) => ({
        ...prev,
        [user_id]: {
          name: user_name,
          risk: risk_level,
          data: sensor_data,
        },
      }));

      if (isUnsafe(sensor_data)) {
        toast.warn(`🚨 ${risk_level} Alert for ${user_name} (${user_id})`);
      }
    });

    return () => socket.disconnect();
  }, []);

  return (
    <Box p={4}>
      <Typography variant="h4" gutterBottom color="primary">
        🧍 Live Safety Alerts for All Workers
      </Typography>

      <Grid container spacing={3}>
        {Object.entries(alertsByWorker).map(([workerId, { name, risk, data }]) => (
          <Grid item xs={12} md={6} lg={4} key={workerId}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Card
                sx={{
                  backgroundColor: getBgColor(risk),
                  borderLeft: `6px solid ${getColor(risk)}`,
                  boxShadow: 3,
                  borderRadius: 3,
                }}
              >
                <CardContent>
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Avatar sx={{ bgcolor: getColor(risk) }}>
                      <PersonIcon />
                    </Avatar>
                    <Box>
                      <Typography variant="h6" color="text.primary">
                        {name} ({workerId})
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Risk: {risk}
                      </Typography>
                    </Box>
                  </Stack>

                  <Divider sx={{ my: 2 }} />

                  <Stack direction="row" spacing={1} flexWrap="wrap">
                    <Chip label={`Temp: ${data.temperature ?? '-'}°C`} />
                    <Chip label={`CO: ${data.co ?? '-'} ppm`} />
                    <Chip label={`PM2.5: ${data.pm ?? '-'} µg/m³`} />
                    <Chip label={`VOC: ${data.voc ?? '-'} ppm`} />
                    {data.humidity && <Chip label={`Humidity: ${data.humidity}%`} />}
                  </Stack>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>
        ))}
      </Grid>

      {Object.keys(alertsByWorker).length === 0 && (
        <Typography mt={4} color="text.secondary">
          No alerts yet. Monitoring in progress...
        </Typography>
      )}
    </Box>
  );
};

export default LiveAlertsAllWorkers;
