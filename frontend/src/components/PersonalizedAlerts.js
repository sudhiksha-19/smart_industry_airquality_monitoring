import React, { useEffect, useRef, useState } from "react";
import {
  Typography,
  Card,
  CardContent,
  Grid,
  Box,
  Chip,
  Divider,
} from "@mui/material";
import { toast } from "react-toastify";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { io } from "socket.io-client";

dayjs.extend(relativeTime);

const PersonalizedAlerts = () => {
  const [alertData, setAlertData] = useState(null); // current alert
  const [safeInfo, setSafeInfo] = useState(null); // current safe alert
  const [workerProfile, setWorkerProfile] = useState(null);
  const [sensorTrend, setSensorTrend] = useState([]);
  const [userInteracted, setUserInteracted] = useState(false);

  const workerId = localStorage.getItem("worker_id");
  const audioRef = useRef(new Audio("/alert.mp3"));

  // Enable sound
  useEffect(() => {
    const handleInteraction = () => setUserInteracted(true);
    window.addEventListener("click", handleInteraction);
    return () => window.removeEventListener("click", handleInteraction);
  }, []);

  const formatDate = (timestamp) => {
    if (!timestamp) return "N/A";
    return `${dayjs(timestamp).fromNow()} (${dayjs(timestamp).format("HH:mm:ss")})`;
  };

  useEffect(() => {
    const socket = io("http://10.191.101.148:5000/worker", {
      transports: ["websocket"],
    });

    socket.on("connect", () => {
      console.log("✅ Socket.IO connected to /worker");
    });

    socket.on("alert", (data) => {
      console.log("📨 Alert received:", data);

      if (data.user_id === workerId) {
        setWorkerProfile({
          name: data.user_name,
          age: data.worker_profile?.age || "N/A",
          health_condition: data.worker_profile?.health_condition || "N/A",
        });

        setSensorTrend((prev) => [
          ...prev.slice(-29),
          { ...data.sensor_data, timestamp: data.sensor_data.timestamp },
        ]);

        if (["Unsafe", "Punsafe"].includes(data.risk_level)) {
          setAlertData(data);
          setSafeInfo(null); // clear safe box
          if (userInteracted) {
            audioRef.current
              .play()
              .catch((err) => console.warn("🔇 Audio play blocked:", err));
          }
          toast.warn(`⚠️ ${data.personalized_advice || "Health Alert!"}`);
        } else if (data.risk_level === "Safe") {
          setAlertData(null);
          setSafeInfo(data);
        }
      }
    });

    socket.on("disconnect", () => {
      console.warn("❌ Disconnected from WebSocket");
    });

    return () => {
      socket.disconnect();
    };
  }, [workerId, userInteracted]);

  return (
    <Box p={3}>
      <Typography variant="h4" gutterBottom color="primary">
        Personalized Health Alerts
      </Typography>

      {/* Worker Profile */}
      <Card sx={{ mb: 3, p: 2 }}>
        <CardContent>
          <Typography variant="h6">👷 Worker Profile</Typography>
          <Divider sx={{ my: 1 }} />
          {workerProfile ? (
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <Typography>Name: {workerProfile.name}</Typography>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Typography>Age: {workerProfile.age}</Typography>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Typography>
                  Health: {workerProfile.health_condition}
                </Typography>
              </Grid>
            </Grid>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No worker profile available.
            </Typography>
          )}
        </CardContent>
      </Card>

      {/* Red Alert Box */}
      {alertData && (
        <Card sx={{ mb: 2, border: "2px solid red", backgroundColor: "#fff3f3" }}>
          <CardContent>
            <Typography variant="h6" color="error">
              ⚠️ {alertData.personalized_advice || "Health risk detected"}
            </Typography>
            <Chip
              label={`Risk Level: ${alertData.risk_level}`}
              color="warning"
              sx={{ mt: 1 }}
            />
            <Typography variant="body2" sx={{ mt: 1 }}>
              ⏱️ {formatDate(alertData.timestamp)}
            </Typography>
            <Typography variant="body2" sx={{ mt: 1 }}>
              PM2.5: {alertData.sensor_data?.pm} µg/m³ | CO:{" "}
              {alertData.sensor_data?.co} ppm | VOC:{" "}
              {alertData.sensor_data?.voc} ppm
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* Safe Info Box */}
      {safeInfo && (
        <Card sx={{ mb: 2, border: "2px solid green", backgroundColor: "#e8f5e9" }}>
          <CardContent>
            <Typography variant="h6" color="green">
              ✅ Safe Condition Detected
            </Typography>
            <Chip
              label={`Risk Level: ${safeInfo.risk_level}`}
              color="success"
              sx={{ mt: 1 }}
            />
            <Typography variant="body2" sx={{ mt: 1 }}>
              ⏱️ {formatDate(safeInfo.timestamp)}
            </Typography>
            <Typography variant="body2" sx={{ mt: 1 }}>
              PM2.5: {safeInfo.sensor_data?.pm} µg/m³ | CO:{" "}
              {safeInfo.sensor_data?.co} ppm | VOC: {safeInfo.sensor_data?.voc} ppm
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* Sensor Trend Chart */}
      <Card sx={{ mt: 4 }}>
        <CardContent>
          <Typography variant="h6">📊 Sensor Trends</Typography>
          {sensorTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={sensorTrend}>
                <XAxis
                  dataKey="timestamp"
                  tickFormatter={(tick) => dayjs(tick).format("HH:mm")}
                />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="temperature"
                  stroke="#ef5350"
                  name="Temp (°C)"
                />
                <Line
                  type="monotone"
                  dataKey="co"
                  stroke="#ff9800"
                  name="CO (ppm)"
                />
                <Line
                  type="monotone"
                  dataKey="pm"
                  stroke="#1976d2"
                  name="PM2.5 (µg/m³)"
                />
                <Line
                  type="monotone"
                  dataKey="voc"
                  stroke="#7b1fa2"
                  name="VOC (ppm)"
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No sensor data yet.
            </Typography>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

export default PersonalizedAlerts;
