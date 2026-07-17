import { Office } from '../types';

export const DEFAULT_OFFICES: Office[] = [
  {
    id: 'osds',
    name: 'OSDS',
    description: 'Office of Student Development and Services',
    systems: [
      {
        id: 'bpmsp',
        name: 'BPMSP Portal',
        description: 'Bagong Pilipinas Merit Scholarship Program.',
        status: 'online',
        apiUrl: 'https://api.bpms.ched.gov.ph/api/dashboard/public/analytics', // empty means it uses mock fallback until set
        mockData: {
          kpis: [
            { label: 'Total Applications', value: '31,391', change: 0, trend: 'neutral' },
            { label: 'Initially Accepted Applications', value: '13,159 (42%)', change: 0, trend: 'neutral' },
            { label: 'Pending Applications', value: '9,693', change: 0, trend: 'neutral' },
            { label: 'Initially Accepted Per Day', value: '199', change: 0, trend: 'neutral' }
          ],
          charts: [
            {
              title: 'Monthly Process Completion Trends',
              type: 'line',
              labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
              datasets: [
                { label: 'Completed Tasks', data: [450, 520, 490, 610, 720, 800, 850], color: '#3b82f6' },
                { label: 'Created Tasks', data: [480, 500, 510, 580, 700, 780, 810], color: '#f59e0b' }
              ]
            },
            {
              title: 'Process Shares by Category',
              type: 'pie',
              labels: ['Scholarship Approval', 'Faculty Grading', 'HR Recruitment', 'Procurement Requests'],
              datasets: [
                { label: 'Share (%)', data: [40, 25, 20, 15] }
              ]
            }
          ],
          table: {
            headers: ['Process ID', 'Name', 'Office', 'Status', 'Initiator', 'Last Updated'],
            rows: [
              { 'Process ID': 'PRC-2026-001', 'Name': 'Procurement Approval', 'Office': 'Finance', 'Status': 'Pending Approval', 'Initiator': 'Juan Dela Cruz', 'Last Updated': '2026-07-06' },
              { 'Process ID': 'SCH-2026-104', 'Name': 'Scholarship Eligibility', 'Office': 'OSDS', 'Status': 'Completed', 'Initiator': 'Maria Santos', 'Last Updated': '2026-07-05' },
              { 'Process ID': 'HRM-2026-089', 'Name': 'Staff Recruitment', 'Office': 'HR', 'Status': 'In Progress', 'Initiator': 'Pedro Penduko', 'Last Updated': '2026-07-04' },
              { 'Process ID': 'FAC-2026-442', 'Name': 'Faculty Evaluation', 'Office': 'Acad Affairs', 'Status': 'Pending Review', 'Initiator': 'Ana Ramos', 'Last Updated': '2026-07-02' },
              { 'Process ID': 'SYS-2026-012', 'Name': 'Database Backup Config', 'Office': 'IT', 'Status': 'Completed', 'Initiator': 'Jose Rizal', 'Last Updated': '2026-07-01' }
            ]
          }
        }
      },
    ]
  },
  {
    id: 'commissioner',
    name: "Commissioner's Office",
    description: 'Executive supervision, resolution tracing, and schedules.',
    systems: [
      {
        id: 'spisys',
        name: 'SPISYS',
        description: 'SUC Profiling Integrated System',
        status: 'online',
        apiUrl: 'https://spisys-backend-kjfc3.ondigitalocean.app/api/dashboard/public/admin/stats',
        mockData: {
          kpis: [
            { label: 'Registered Personnel', value: '845', change: 2, trend: 'up' },
            { label: 'Active Document Tasks', value: '112', change: -14, trend: 'up' },
            { label: 'Avg. Route Turnaround', value: '2 hrs', change: -12, trend: 'up' },
            { label: 'System Uptime', value: '100%', change: 0, trend: 'up' }
          ],
          charts: [
            {
              title: 'Document Routing Traffic (Daily)',
              type: 'bar',
              labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
              datasets: [
                { label: 'Received Docs', data: [45, 55, 62, 48, 38], color: '#f97316' },
                { label: 'Processed Docs', data: [40, 52, 58, 50, 42], color: '#22c55e' }
              ]
            },
            {
              title: 'Staff Allocation by Division',
              type: 'pie',
              labels: ['Policy', 'Legal', 'Admin', 'Operations'],
              datasets: [
                { label: 'Employees (%)', data: [35, 20, 15, 30] }
              ]
            }
          ],
          table: {
            headers: ['Document ID', 'Subject', 'Sender', 'Recipient', 'Status', 'Queue Time'],
            rows: [
              { 'Document ID': 'DOC-2026-9081', 'Subject': 'MOU for Academic Partnership', 'Sender': 'Dr. Clara Samson', 'Recipient': 'Office of the Commissioner', 'Status': 'For Signature', 'Queue Time': '45 mins' },
              { 'Document ID': 'DOC-2026-9082', 'Subject': 'Budget Realignment Request', 'Sender': 'Finance Dept', 'Recipient': 'OSDS Director', 'Status': 'Under Review', 'Queue Time': '1 hr' },
              { 'Document ID': 'DOC-2026-9083', 'Subject': 'HEI Renewal Permit', 'Sender': 'St. Jude College', 'Recipient': 'HEI Inspectorate', 'Status': 'Approved', 'Queue Time': '3 hrs' }
            ]
          }
        }
      },
      {
        id: 'travel-authority',
        name: 'TAS',
        description: 'Travel Authority System',
        status: 'online',
        apiUrl: 'https://travel-authority-app-ie8st.ondigitalocean.app/api/dashboard/public',
        mockData: {
          kpis: [
            { label: 'Total Applications', value: '37', change: 0, trend: 'neutral' },
            { label: 'Approved Requests', value: '27 (73%)', change: 0, trend: 'neutral' },
            { label: 'Pending Requests', value: '4', change: 0, trend: 'neutral' },
            { label: 'Disapproved Requests', value: '4', change: 0, trend: 'neutral' }
          ],
          charts: [
            {
              title: 'Travel Applications by SUC',
              type: 'horizontal-bar',
              labels: [
                'Bulacan Agricultural State College',
                'Cotabato State University',
                'Mountain Province State University',
                'J.H. Cerilles State College',
                'Eastern Visayas State University',
                'Philippine Merchant Marine Academy',
                'Davao Oriental State University',
                'University of Rizal System'
              ],
              datasets: [{ label: 'Permits', data: [6, 5, 4, 4, 3, 2, 2, 2], color: '#6366f1' }]
            },
            {
              title: 'Travel Type Distribution',
              type: 'pie',
              labels: ['Personal Travel', 'Official Travel'],
              datasets: [{ label: 'Travels', data: [16, 21] }]
            },
            {
              title: 'Detailed Status Distribution',
              type: 'pie',
              labels: ['Approved', 'Endorsed to Chairperson', 'Late Submission Requested', 'Disapproved', 'Pending'],
              datasets: [{ label: 'Applications', data: [27, 1, 1, 4, 4] }]
            }
          ],
          table: {
            headers: ['RANK', 'STATE UNIVERSITY / COLLEGE', 'TRAVEL PERMITS ISSUED', 'SHARE OF TOTAL'],
            rows: [
              { 'RANK': '🏆', 'STATE UNIVERSITY / COLLEGE': 'Bulacan Agricultural State College', 'TRAVEL PERMITS ISSUED': 6, 'SHARE OF TOTAL': '16%' },
              { 'RANK': '🥈', 'STATE UNIVERSITY / COLLEGE': 'Cotabato State University', 'TRAVEL PERMITS ISSUED': 5, 'SHARE OF TOTAL': '14%' },
              { 'RANK': '🥉', 'STATE UNIVERSITY / COLLEGE': 'Mountain Province State University', 'TRAVEL PERMITS ISSUED': 4, 'SHARE OF TOTAL': '11%' },
              { 'RANK': '#4', 'STATE UNIVERSITY / COLLEGE': 'J.H. Cerilles State College', 'TRAVEL PERMITS ISSUED': 4, 'SHARE OF TOTAL': '11%' },
              { 'RANK': '#5', 'STATE UNIVERSITY / COLLEGE': 'Eastern Visayas State University', 'TRAVEL PERMITS ISSUED': 3, 'SHARE OF TOTAL': '8%' },
              { 'RANK': '#6', 'STATE UNIVERSITY / COLLEGE': 'Philippine Merchant Marine Academy', 'TRAVEL PERMITS ISSUED': 2, 'SHARE OF TOTAL': '5%' },
              { 'RANK': '#7', 'STATE UNIVERSITY / COLLEGE': 'Davao Oriental State University', 'TRAVEL PERMITS ISSUED': 2, 'SHARE OF TOTAL': '5%' },
              { 'RANK': '#8', 'STATE UNIVERSITY / COLLEGE': 'University of Rizal System', 'TRAVEL PERMITS ISSUED': 2, 'SHARE OF TOTAL': '5%' }
            ]
          }
        }
      }
    ]
  }
];
