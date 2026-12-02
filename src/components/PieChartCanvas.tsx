import { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

interface PieChartCanvasProps {
  labels: string[];
  data: number[];
  colors: string[];
  tooltipFormatter: (value: number) => string;
  onSliceClick?: (index: number) => void;
}

export function PieChartCanvas({
  labels,
  data,
  colors,
  tooltipFormatter,
  onSliceClick,
}: PieChartCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<'pie', number[], string> | null>(null);
  const onSliceClickRef = useRef(onSliceClick);
  const tooltipFormatterRef = useRef(tooltipFormatter);

  onSliceClickRef.current = onSliceClick;
  tooltipFormatterRef.current = tooltipFormatter;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    chartRef.current = new Chart<'pie', number[], string>(ctx, {
      type: 'pie',
      data: {
        labels,
        datasets: [
          {
            data,
            backgroundColor: colors,
            borderColor: '#ffffff',
            borderWidth: 2.5,
            hoverOffset: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '0%',
        onClick: (_event, elements) => {
          if (elements.length > 0 && onSliceClickRef.current) {
            onSliceClickRef.current(elements[0].index);
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#2b0a0c',
            titleColor: '#c9a24e',
            bodyColor: '#faf8f5',
            borderColor: 'rgba(201, 162, 78, 0.45)',
            borderWidth: 1,
            padding: 12,
            callbacks: {
              label: (context) => {
                const val = Number(context.raw);
                return tooltipFormatterRef.current(val);
              },
            },
          },
        },
      },
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [labels, data, colors]);

  return (
    <div className="relative w-full max-w-[300px] h-[300px]">
      <canvas ref={canvasRef} />
    </div>
  );
}
