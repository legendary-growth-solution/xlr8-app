import React, { useEffect, useState } from 'react';
import { Box, Paper, Typography } from '@mui/material';
import { Chart } from 'src/components/chart';
import { api } from 'src/api/api';
import { SessionLapGraphSkeleton } from 'src/components/skeleton';

interface Lap {
  id: string;
  lap_time: number;
  lap_number: number;
  timestamp: string;
  last_ts: string;
  user_id: string;
  user_name: string;
  duration?: number;
}

// Lap durations are stored in hundredths of a second (2770 = 27.70s). Two-digit values
// are whole seconds written without hundredths, so scale them like the backend does.
// Returns real seconds as a number: do NOT round-trip through string formatting, because
// dropped trailing zeros change the digit count and shift the value by 10x.
const durationToSeconds = (duration: number): number => {
  const normalized = duration >= 10 && duration < 100 ? duration * 100 : duration;
  return Math.round(normalized) / 100;
};

// Keep the y-axis on the normal racing range so one stoppage or timing glitch
// does not flatten everyone else. Values outside stay in the data (visible in the
// tooltip and when zoomed out), they are just cut off by the axis.
const getYRange = (seconds: number[]): { min: number; max: number } | null => {
  if (!seconds.length) return null;
  const sorted = [...seconds].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const normal = sorted.filter((s) => s >= median * 0.5 && s <= median * 2);
  return {
    min: Math.floor(Math.min(...normal) * 0.95),
    max: Math.ceil(Math.max(...normal) * 1.05),
  };
};

interface SessionLapGraphProps {
  sessionId: string;
}

const SessionLapGraph: React.FC<SessionLapGraphProps> = ({ sessionId }) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [chartData, setChartData] = useState<any[]>([]);
  const [lapNumbers, setLapNumbers] = useState<number[]>([]);
  const [yRange, setYRange] = useState<{ min: number; max: number } | null>(null);
  const [hiddenLaps, setHiddenLaps] = useState<number>(0);

  useEffect(() => {
    if (sessionId) {
      api.session
        .getSessionLaps(sessionId)
        .then((response: any) => {
          const { laps } = response;

          const userLaps: Record<string, any> = {};

          const allLapNumbers = [...new Set(laps.map((lap: Lap) => lap.lap_number))].sort(
            (a, b) => (a as number) - (b as number)
          );
          setLapNumbers(allLapNumbers as number[]);

          laps.forEach((lap: Lap) => {
            if (!userLaps[lap.user_id]) {
              userLaps[lap.user_id] = {
                name: lap.user_name,
                data: Array(allLapNumbers.length).fill(null),
              };
            }

            const lapIndex = allLapNumbers.indexOf(lap.lap_number);
            if (lapIndex !== -1 && lap.duration) {
              userLaps[lap.user_id].data[lapIndex] = durationToSeconds(lap.duration);
            }
          });

          const series = Object.values(userLaps);
          const allSeconds = series.flatMap((s: any) =>
            s.data.filter((v: number | null) => typeof v === 'number')
          ) as number[];
          const range = getYRange(allSeconds);
          setYRange(range);
          setHiddenLaps(
            range ? allSeconds.filter((v) => v < range.min || v > range.max).length : 0
          );
          setChartData(series);
          setLoading(false);
        })
        .catch((error) => {
          console.error('Error fetching lap data for graph:', error);
          setLoading(false);
        });
    }
  }, [sessionId]);

  const chartOptions = {
    chart: {
      type: 'line' as const,
      zoom: {
        enabled: true,
      },
      toolbar: {
        show: true,
      },
    },
    dataLabels: {
      enabled: false,
    },
    stroke: {
      width: 3,
      // Straight segments: a smoothed spline overshoots and draws dips that are not in the data.
      curve: 'straight' as any,
    },
    markers: {
      size: 3,
      hover: { size: 5 },
    },
    title: {
      text: 'Lap Times Comparison',
      align: 'left' as any,
    },
    grid: {
      row: {
        colors: ['#f3f3f3', 'transparent'],
        opacity: 0.5,
      },
    },
    xaxis: {
      categories: lapNumbers,
      title: {
        text: 'Lap Number',
      },
    },
    yaxis: {
      title: {
        text: 'Time (seconds)',
      },
      ...(yRange ? { min: yRange.min, max: yRange.max } : {}),
      labels: {
        formatter: (value: number) => value.toFixed(1),
      },
    },
    tooltip: {
      y: {
        formatter(value: string | number) {
          return typeof value === 'number' ? `${value.toFixed(2)} seconds` : value;
        },
      },
    },
    legend: {
      position: 'top' as const,
    },
  };

  return (
    <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column' }}>
      {loading ? (
        <SessionLapGraphSkeleton />
      ) : (
        <Paper
          sx={{
            p: 2,
            height: 'calc(100vh - 200px)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Box sx={{ flex: 1, minHeight: 0 }}>
            <Chart type="line" series={chartData} options={chartOptions} height="100%" />
          </Box>
          {hiddenLaps > 0 && (
            <Typography variant="caption" color="text.secondary" sx={{ pt: 1, flexShrink: 0 }}>
              {hiddenLaps} lap{hiddenLaps > 1 ? 's' : ''} outside the normal range (stoppages or
              timing glitches) are cut off the graph. Hover the line or use the Table view to see
              them.
            </Typography>
          )}
        </Paper>
      )}
    </Box>
  );
};

export default SessionLapGraph;
