
import { useState, useEffect } from 'react';
import { useSocket } from '../context/SocketContext.jsx';
import { telemetryService } from '../services/telemetryService.js';

export function useTelemetry(
  targetDeviceId = 'TURBINE_001',
  maxDataPoints = 30
) {
  const { socket, isConnected } = useSocket();

  const [dataPoints, setDataPoints] = useState([]);
  const [currentReading, setCurrentReading] = useState(null);
  const [devices, setDevices] = useState([]);

  // Load initial device list and telemetry history
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        const [devList, history] = await Promise.all([
          telemetryService.getDevices(),
          telemetryService.getHistory(
            targetDeviceId,
            maxDataPoints
          ),
        ]);

        if (!isMounted) return;

        setDevices(devList || []);

        const readings = Array.isArray(history)
          ? history
          : [];

        setDataPoints(readings);

        setCurrentReading(
          readings.length > 0
            ? readings[readings.length - 1]
            : null
        );
      } catch (err) {
        if (isMounted) {
          console.warn(
            '[useTelemetry] Failed to load initial data:',
            err.message
          );
        }
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, [targetDeviceId, maxDataPoints]);

  // Listen for real-time telemetry updates
  useEffect(() => {
    if (!socket) return;

    const handleUpdate = (reading) => {
      if (!reading || !reading.deviceId) return;

      // Update device status and latest reading
      setDevices((prevDevices) =>
        prevDevices.map((device) =>
          device.deviceId === reading.deviceId
            ? {
                ...device,
                lastReading: reading,
                status: 'online',
                lastSeen:
                  reading.timestamp || new Date().toISOString(),
              }
            : device
        )
      );

      // Update selected device telemetry
      if (reading.deviceId !== targetDeviceId) return;

      setCurrentReading(reading);

      setDataPoints((prevDataPoints) => {
        const updatedData = [...prevDataPoints, reading];

        if (updatedData.length > maxDataPoints) {
          return updatedData.slice(-maxDataPoints);
        }

        return updatedData;
      });
    };

    socket.on('telemetry:update', handleUpdate);

    return () => {
      socket.off('telemetry:update', handleUpdate);
    };
  }, [socket, targetDeviceId, maxDataPoints]);

  return {
    dataPoints,
    currentReading,
    devices,
    isConnected,
  };
}
