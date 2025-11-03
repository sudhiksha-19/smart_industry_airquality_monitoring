import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Chip,
  Divider,
  Button,
} from "@mui/material";
import { Download, Warning, CheckCircle } from "@mui/icons-material";
import io from "socket.io-client";
import Papa from "papaparse";
import { saveAs } from "file-saver";

// Connect to WebSocket
const socket = io("http://localhost:5000/admin");


const EnhancedAlertsDashboard = () => {
  const [alerts, setAlerts] = useState([]);
  const [workers, setWorkers] = useState([]);

  useEffect(() => {
    fetch("http://localhost:5000/api/workers")
      .then((res) => res.json())
      .then(setWorkers)
      .catch((err) => console.error("Worker fetch error:", err));
  }, []);

  useEffect(() => {
    socket.on("connect", () => {
      console.log("🟢 Connected to WebSocket");
    });

    socket.on("alert", (data) => {
      setAlerts((prev) => [data, ...prev.slice(0, 49)]);
    });

    socket.on("disconnect", () => {
      console.log("🔌 Disconnected from WebSocket");
    });

    return () => socket.disconnect();
  }, []);

  const getWorkerDetails = (user_id) => {
    const w = workers.find((w) => w.worker_id === user_id);
    return w
      ? { name: w.name, zone: w.work_environment || "Unknown Zone" }
      : { name: user_id, zone: "Unknown Zone" };
  };

  const exportCSV = (type) => {
    const filtered = alerts.filter((a) => a.risk_level === type);
    const data = filtered.map((a) => ({
      Name: getWorkerDetails(a.user_id).name,
      Zone: getWorkerDetails(a.user_id).zone,
      Risk_Level: a.risk_level,
      Model_Prediction: a.model_label,
      Fuzzy_Risk: a.fuzzy_risk,
      Flags: a.flags?.join(" | "),
      Timestamp: a.sensor_data.timestamp,
    }));
    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    saveAs(blob, `${type}_alerts.csv`);
  };

  const AlertCard = ({ alert }) => {
    const { name, zone } = getWorkerDetails(alert.user_id);
    const isUnsafe = alert.risk_level === "Unsafe";

    return (
      <Card
        sx={{
          mb: 2,
          borderLeft: `6px solid ${isUnsafe ? "#d32f2f" : "#2e7d32"}`,
          bgcolor: isUnsafe ? "#ffebee" : "#e8f5e9",
          boxShadow: 2,
        }}
      >
        <CardContent>
          <Typography variant="h6" color={isUnsafe ? "error" : "success"}>
            {isUnsafe ? <Warning /> : <CheckCircle />} {name} — Zone: {zone}
          </Typography>

          <Typography sx={{ mt: 1 }}>
            <strong>Risk:</strong> {alert.risk_level} |{" "}
            <strong>Model:</strong> {alert.model_label} |{" "}
            <strong>Fuzzy:</strong> {alert.fuzzy_risk}
          </Typography>

          {isUnsafe && (
            <>
              <Typography sx={{ mt: 1 }}>
                <strong>Alert:</strong> {alert.alert}
              </Typography>
              <Grid container spacing={1} sx={{ mt: 1 }}>
                {alert.flags?.map((flag, i) => (
                  <Grid item key={i}>
                    <Chip label={flag} color="error" />
                  </Grid>
                ))}
              </Grid>
            </>
          )}

          <Divider sx={{ my: 1 }} />
          <Typography variant="caption" color="text.secondary">
            ⏱ {new Date(alert.sensor_data.timestamp).toLocaleString()}
          </Typography>
        </CardContent>
      </Card>
    );
  };

  const unsafeAlerts = alerts.filter((a) => a.risk_level === "Unsafe");
  const safeAlerts = alerts.filter((a) => a.risk_level === "Safe");

  return (
    <Box sx={{ p: 4 }}>
      <Typography variant="h4" gutterBottom>
        🧭 Worker Alerts Dashboard by Zone
      </Typography>

      <Box sx={{ display: "flex", gap: 2, mb: 3 }}>
        <Button
          variant="contained"
          color="error"
          onClick={() => exportCSV("Unsafe")}
          startIcon={<Download />}
        >
          Export Unsafe CSV
        </Button>
        <Button
          variant="contained"
          color="success"
          onClick={() => exportCSV("Safe")}
          startIcon={<Download />}
        >
          Export Safe CSV
        </Button>
      </Box>

      <Typography variant="h5" sx={{ mt: 2, mb: 1 }}>
        🚨 Unsafe Alerts
      </Typography>
      {unsafeAlerts.length === 0 ? (
        <Typography>No unsafe alerts yet.</Typography>
      ) : (
        unsafeAlerts.map((a, i) => <AlertCard alert={a} key={i} />)
      )}

      
    </Box>
  );
};

export default EnhancedAlertsDashboard;
