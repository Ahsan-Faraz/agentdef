"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { alertsByHour, severityInfo } from "@/data/alpha";
import { palette } from "@/lib/palette";

const tooltip = {
  contentStyle: {
    background: "rgb(19 20 23 / 0.92)",
    border: "1px solid rgb(255 255 255 / 0.1)",
    borderRadius: 8,
    fontSize: 12,
    color: palette.fg,
  },
  itemStyle: { color: palette.fg, padding: 0 },
  labelStyle: { color: palette.muted, marginBottom: 4 },
  cursor: { fill: "rgb(255 255 255 / 0.04)" },
} as const;

/** Alerts per hour, stacked by Side A severity. */
export function AlertActivityChart() {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer>
        <BarChart data={alertsByHour} margin={{ top: 8, right: 4, bottom: 0, left: -18 }} barCategoryGap="22%">
          <CartesianGrid stroke={palette.border} strokeDasharray="2 4" vertical={false} />
          <XAxis dataKey="hour" stroke={palette.subtle} fontSize={11} tickLine={false} axisLine={false} interval={3} />
          <YAxis stroke={palette.subtle} fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip {...tooltip} />
          <Bar dataKey="low" name="Low" stackId="s" fill={severityInfo.low.color} isAnimationActive={false} />
          <Bar dataKey="medium" name="Medium" stackId="s" fill={severityInfo.medium.color} isAnimationActive={false} />
          <Bar dataKey="high" name="High" stackId="s" fill={severityInfo.high.color} radius={[2, 2, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
