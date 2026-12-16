const limits = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5];

export function createMetrics() {
  const series = new Map();
  return {
    observe(method, route, status, seconds) {
      // Only fixed route names and a bounded method set become labels.
      const verb = ['GET', 'POST', 'DELETE', 'HEAD', 'PUT', 'PATCH', 'OPTIONS'].includes(method) ? method : 'OTHER';
      const labels = `method="${verb}",route="${route}",status="${status}"`;
      const value = series.get(labels) ?? { count: 0, sum: 0, buckets: limits.map(() => 0) };
      value.count++;
      value.sum += seconds;
      limits.forEach((limit, index) => { if (seconds <= limit) value.buckets[index]++; });
      series.set(labels, value);
    },
    render() {
      const lines = [
        '# HELP forge_http_requests_total Completed HTTP requests excluding metrics scrapes.',
        '# TYPE forge_http_requests_total counter',
      ];
      for (const [labels, value] of series) lines.push(`forge_http_requests_total{${labels}} ${value.count}`);
      lines.push('# HELP forge_http_request_duration_seconds HTTP request duration in seconds.', '# TYPE forge_http_request_duration_seconds histogram');
      for (const [labels, value] of series) {
        limits.forEach((limit, index) => lines.push(`forge_http_request_duration_seconds_bucket{${labels},le="${limit}"} ${value.buckets[index]}`));
        lines.push(`forge_http_request_duration_seconds_bucket{${labels},le="+Inf"} ${value.count}`,
          `forge_http_request_duration_seconds_sum{${labels}} ${value.sum}`,
          `forge_http_request_duration_seconds_count{${labels}} ${value.count}`);
      }
      lines.push('# HELP forge_process_uptime_seconds Process uptime in seconds.', '# TYPE forge_process_uptime_seconds gauge',
        `forge_process_uptime_seconds ${process.uptime()}`);
      return lines.join('\n') + '\n';
    },
  };
}
