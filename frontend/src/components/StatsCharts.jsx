import React, { useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Label, Pie, PieChart, Sector, XAxis, YAxis } from "recharts";
import { TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/EmptyState";
import { RANGES, RANGE_LABELS, dailySeries } from "@/lib/analytics";

const shortDay = (value) => new Date(`${value}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const dot = (color) => <span aria-hidden className="h-3 w-3 shrink-0 rounded-[3px]" style={{ backgroundColor: color }} />;

/** Interactive pie (donut). rows = [{ name, count, fill }] */
export function PieCard({ title, description, rows }) {
  const [picked, setPicked] = useState(null);
  const active = rows.find((r) => r.name === picked) || rows.find((r) => r.count > 0) || rows[0];
  const total = rows.reduce((n, r) => n + r.count, 0);
  const config = Object.fromEntries(rows.map((r) => [r.name, { label: r.name }]));
  const shape = ({ outerRadius = 0, ...props }) => (props.payload?.name === active.name ? (
    <g>
      <Sector {...props} outerRadius={outerRadius + 10} />
      <Sector {...props} outerRadius={outerRadius + 25} innerRadius={outerRadius + 12} />
    </g>
  ) : <Sector {...props} outerRadius={outerRadius} />);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        {total > 0 && (
          <CardAction>
            <Select value={active.name} onValueChange={setPicked}>
              <SelectTrigger aria-label={`Select slice for ${title}`} className="h-8 w-[170px] rounded-lg text-xs"><SelectValue /></SelectTrigger>
              <SelectContent align="end" className="rounded-xl">
                {rows.map((r) => <SelectItem key={r.name} value={r.name} className="rounded-lg text-xs"><span className="flex items-center gap-2">{dot(r.fill)}{r.name}</span></SelectItem>)}
              </SelectContent>
            </Select>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex-1">
        {total === 0 ? <EmptyState className="py-8" title="No requests yet" /> : (
          <>
            <ChartContainer config={config} className="mx-auto aspect-square w-full max-w-[280px]">
              <PieChart>
                <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel nameKey="name" />} />
                <Pie data={rows} dataKey="count" nameKey="name" innerRadius={60} outerRadius={90} strokeWidth={5} shape={shape} onClick={(slice) => setPicked(slice.name)}>
                  <Label content={({ viewBox }) => (viewBox && "cx" in viewBox ? (
                    <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                      <tspan x={viewBox.cx} y={viewBox.cy} className="fill-slate-900 text-3xl font-bold">{active.count.toLocaleString()}</tspan>
                      <tspan x={viewBox.cx} y={(viewBox.cy || 0) + 24} className="fill-slate-500">{active.name}</tspan>
                    </text>
                  ) : null)} />
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-slate-600">
              {rows.map((r) => <span key={r.name} className="flex items-center gap-1.5">{dot(r.fill)}{r.name} ({r.count})</span>)}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/** Stacked bar chart with legend. series = [{ key, label, color }], rows = [{ name, [key]: number }] */
export function StackedBarCard({ title, description, rows, series, summary }) {
  const config = Object.fromEntries(series.map((s) => [s.key, { label: s.label, color: s.color }]));
  const total = rows.reduce((n, r) => n + series.reduce((m, s) => m + r[s.key], 0), 0);
  const shorten = (v) => (v.length > 12 ? `${v.slice(0, 11)}…` : v);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        {total === 0 ? <EmptyState className="py-8" title="No requests to show yet" /> : (
          <ChartContainer config={config} className="aspect-auto h-[300px] w-full">
            <BarChart accessibilityLayer data={rows}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={10} tickFormatter={shorten} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              {series.map((s, i) => <Bar key={s.key} dataKey={s.key} stackId="a" fill={`var(--color-${s.key})`} maxBarSize={56} radius={i === 0 ? [0, 0, 4, 4] : [4, 4, 0, 0]} />)}
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
      {summary && total > 0 && <CardFooter className="text-xs text-slate-500">{summary}</CardFooter>}
    </Card>
  );
}

const areaConfig = { created: { label: "New requests", color: "var(--chart-1)" }, resolved: { label: "Resolved", color: "var(--chart-2)" } };

/** Interactive area chart: new vs resolved per day, compared with the period before. */
export function TrendAreaCard({ reports, range, onRangeChange }) {
  const days = RANGES[range];
  const both = dailySeries(reports, days * 2);
  const series = both.slice(days);
  const sum = (rows) => rows.reduce((n, r) => n + r.created, 0);
  const now = sum(series), before = sum(both.slice(0, days));
  const change = before ? Math.round(((now - before) / before) * 1000) / 10 : null;
  const Icon = change < 0 ? TrendingDown : TrendingUp;

  return (
    <Card>
      <CardHeader className="border-b border-slate-100">
        <CardTitle>Requests over time</CardTitle>
        <CardDescription>New requests compared with requests resolved each day</CardDescription>
        <CardAction>
          <Select value={range} onValueChange={onRangeChange}>
            <SelectTrigger aria-label="Select time range" className="w-[150px] rounded-lg"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-xl">{Object.entries(RANGE_LABELS).map(([value, label]) => <SelectItem key={value} value={value} className="rounded-lg">{label}</SelectItem>)}</SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6">
        <ChartContainer config={areaConfig} className="aspect-auto h-[250px] w-full">
          <AreaChart accessibilityLayer data={series} margin={{ left: 4, right: 12 }}>
            <defs>
              {Object.keys(areaConfig).map((key) => (
                <linearGradient key={key} id={`fill-${key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={`var(--color-${key})`} stopOpacity={0.8} />
                  <stop offset="95%" stopColor={`var(--color-${key})`} stopOpacity={0.1} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} minTickGap={32} tickFormatter={shortDay} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
            <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" labelFormatter={(_, payload) => (payload?.[0]?.payload?.date ? shortDay(payload[0].payload.date) : "")} />} />
            {/* monotone, not natural: a natural curve can dip below zero on daily counts */}
            {Object.keys(areaConfig).map((key) => <Area key={key} dataKey={key} type="monotone" fill={`url(#fill-${key})`} stroke={`var(--color-${key})`} />)}
            <ChartLegend content={<ChartLegendContent />} />
          </AreaChart>
        </ChartContainer>
      </CardContent>
      <CardFooter className="flex-col items-start gap-1 text-sm">
        <div className="flex items-center gap-2 font-medium">
          {change == null ? `${now} new request${now === 1 ? "" : "s"} in this period` : change === 0 ? "No change from the previous period" : <>New requests {change > 0 ? "up" : "down"} {Math.abs(change)}% from the previous period <Icon className="h-4 w-4" /></>}
        </div>
        <div className="text-xs text-slate-500">{RANGE_LABELS[range]}</div>
      </CardFooter>
    </Card>
  );
}
