import React, { useState, useEffect } from 'react';
import { Clock, Download, User, Calendar, Timer, Coffee, LogIn, LogOut, Shield, Utensils } from 'lucide-react';
import '../App.css';

const AttendanceTracker = () => {
  const [attendanceData, setAttendanceData] = useState([]);
  const [currentEmployee, setCurrentEmployee] = useState('');
  const [currentStatus, setCurrentStatus] = useState('out'); 
  const [todayRecord, setTodayRecord] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [userRole, setUserRole] = useState('employee'); 
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [adminCredentials, setAdminCredentials] = useState({ username: '', password: '' });
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [isUnavailablePopupOpen, setIsUnavailablePopupOpen] = useState(false);
  const [unavailableReason, setUnavailableReason] = useState('');

  
  const ADMIN_USERNAME = 'admin';
  const ADMIN_PASSWORD = 'admin123';

  
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  
  useEffect(() => {
    if (isLoggedIn && userRole === 'employee') {
      const today = new Date().toDateString();
      const todayData = attendanceData.find(record => 
        record.employee === currentEmployee && record.date === today
      );
      setTodayRecord(todayData || null);
      
      if (todayData) {
        if (todayData.status === 'absent') {
          setCurrentStatus('absent');
        } else if (todayData.lunchOut && !todayData.lunchIn) {
          setCurrentStatus('lunch');
        } else if (todayData.breakOut && !todayData.breakIn) {
          setCurrentStatus('break');
        } else if (todayData.checkIn && !todayData.checkOut) {
          setCurrentStatus('in');
        } else {
          setCurrentStatus('out');
        }
      }
    }
  }, [currentEmployee, attendanceData, isLoggedIn, userRole]);

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', { 
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const calculateWorkingHours = (record) => {
    if (!record.checkIn || record.status === 'absent') return '0:00';
    
    const checkInTime = new Date(`${record.date} ${record.checkIn}`);
    const checkOutTime = record.checkOut ? new Date(`${record.date} ${record.checkOut}`) : new Date();
    
    let totalMinutes = (checkOutTime - checkInTime) / (1000 * 60);
    
  
    if (record.breakOut && record.breakIn) {
      const breakOutTime = new Date(`${record.date} ${record.breakOut}`);
      const breakInTime = new Date(`${record.date} ${record.breakIn}`);
      const breakMinutes = (breakInTime - breakOutTime) / (1000 * 60);
      totalMinutes -= breakMinutes;
    }

    
    if (record.lunchOut && record.lunchIn) {
      const lunchOutTime = new Date(`${record.date} ${record.lunchOut}`);
      const lunchInTime = new Date(`${record.date} ${record.lunchIn}`);
      const lunchMinutes = (lunchInTime - lunchOutTime) / (1000 * 60);
      totalMinutes -= lunchMinutes;
    }
    
    const hours = Math.floor(totalMinutes / 60);
    const minutes = Math.round(totalMinutes % 60);
    
    return `${hours}:${minutes.toString().padStart(2, '0')}`;
  };

  const handleLogin = () => {
    if (userRole === 'admin') {
      if (adminCredentials.username === ADMIN_USERNAME && adminCredentials.password === ADMIN_PASSWORD) {
        setIsLoggedIn(true);
      } else {
        alert('Invalid admin credentials');
      }
    } else {
      if (currentEmployee.trim()) {
        setIsLoggedIn(true);
      } else {
        alert('Please enter employee name');
      }
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setCurrentEmployee('');
    setAdminCredentials({ username: '', password: '' });
    setTodayRecord(null);
    setCurrentStatus('out');
  };

  const handleMarkUnavailable = () => {
    if (!unavailableReason.trim()) {
      alert('Please enter a reason for absence');
      return;
    }

    const today = new Date().toDateString();
    const time = formatTime(new Date());
    
    const newRecord = {
      employee: currentEmployee,
      date: today,
      checkIn: null,
      checkOut: null,
      breakOut: null,
      breakIn: null,
      lunchOut: null,
      lunchIn: null,
      reason: unavailableReason,
      status: 'absent',
      timeMarked: time,
    };
    
    setAttendanceData(prev => [...prev, newRecord]);
    setTodayRecord(newRecord);
    setCurrentStatus('absent');
    setIsUnavailablePopupOpen(false);
    setUnavailableReason('');
  };

  const handleTimeAction = (action) => {
    const today = new Date().toDateString();
    const time = formatTime(new Date());
    
    if (action === 'checkIn' && !todayRecord) {
      const newRecord = {
        employee: currentEmployee,
        date: today,
        checkIn: time,
        checkOut: null,
        breakOut: null,
        breakIn: null,
        lunchOut: null,
        lunchIn: null,
        reason: null,
        status: 'present',
        timeMarked: time,
      };
      setAttendanceData(prev => [...prev, newRecord]);
      setTodayRecord(newRecord);
      setCurrentStatus('in');
      return;
    }

    if (!todayRecord) return;

    const updatedRecord = { ...todayRecord };
    
    switch (action) {
      case 'checkOut':
        updatedRecord.checkOut = time;
        setCurrentStatus('out');
        break;
      case 'breakOut':
        updatedRecord.breakOut = time;
        setCurrentStatus('break');
        break;
      case 'breakIn':
        updatedRecord.breakIn = time;
        setCurrentStatus('in');
        break;
      case 'lunchOut':
        updatedRecord.lunchOut = time;
        setCurrentStatus('lunch');
        break;
      case 'lunchIn':
        updatedRecord.lunchIn = time;
        setCurrentStatus('in');
        break;
      default:
        break;
    }
    
    setAttendanceData(prev => 
      prev.map(record => 
        record === todayRecord ? updatedRecord : record
      )
    );
    setTodayRecord(updatedRecord);
  };

  const exportToExcel = () => {
    if (attendanceData.length === 0) {
      alert('No data to export');
      return;
    }

    const exportData = attendanceData.map(record => ({
      Employee: record.employee,
      Date: record.date,
      Status: record.status || 'present',
      'Check In': record.checkIn || '-',
      'Check Out': record.checkOut || '-',
      'Break Out': record.breakOut || '-',
      'Break In': record.breakIn || '-',
      'Lunch Out': record.lunchOut || '-',
      'Lunch In': record.lunchIn || '-',
      'Total Working Hours': calculateWorkingHours(record),
      'Reason': record.reason || '-'
    }));


    const csvContent = [
      Object.keys(exportData[0]).join(','),
      ...exportData.map(row => Object.values(row).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_report_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'in': return 'status-working';
      case 'break': return 'status-break';
      case 'lunch': return 'status-lunch';
      case 'absent': return 'status-absent';
      case 'out': return 'status-out';
      default: return 'status-out';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'in': return 'Working';
      case 'break': return 'On Break';
      case 'lunch': return 'At Lunch';
      case 'absent': return 'Absent';
      case 'out': return 'Checked Out';
      default: return 'Not Checked In';
    }
  };

  const getFilteredAttendance = () => {
    return attendanceData.filter(record => record.date === new Date(selectedDate).toDateString());
  };

  
  if (!isLoggedIn) {
    return (
      <div className="login-screen">
        <div className="login-card">
          <div className="login-header">
            <Clock className="login-icon" />
            <h1 className="login-title">Attendance Tracker</h1>
            <p className="login-subtitle">Please select your role to continue</p>
          </div>

          <div className="role-selection">
            <label className="role-label">Select Role</label>
            <div className="role-buttons">
              <button
                onClick={() => setUserRole('employee')}
                className={`role-button ${userRole === 'employee' ? 'role-button-active' : ''}`}
              >
                <User className="role-icon" />
                Employee
              </button>
              <button
                onClick={() => setUserRole('admin')}
                className={`role-button ${userRole === 'admin' ? 'role-button-active' : ''}`}
              >
                <Shield className="role-icon" />
                Admin
              </button>
            </div>
          </div>

          {userRole === 'employee' && (
            <div className="input-group">
              <label className="input-label">Employee Name</label>
              <input
                type="text"
                value={currentEmployee}
                onChange={(e) => setCurrentEmployee(e.target.value)}
                placeholder="Enter your name"
                className="text-input"
                onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
              />
            </div>
          )}

          {userRole === 'admin' && (
            <div className="admin-inputs">
              <div className="input-group">
                <label className="input-label">Username</label>
                <input
                  type="text"
                  value={adminCredentials.username}
                  onChange={(e) => setAdminCredentials(prev => ({ ...prev, username: e.target.value }))}
                  placeholder="Enter username"
                  className="text-input"
                />
              </div>
              <div className="input-group">
                <label className="input-label">Password</label>
                <input
                  type="password"
                  value={adminCredentials.password}
                  onChange={(e) => setAdminCredentials(prev => ({ ...prev, password: e.target.value }))}
                  placeholder="Enter password"
                  className="text-input"
                  onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                />
              </div>
              <div className="demo-credentials">
                Demo credentials: admin / admin123
              </div>
            </div>
          )}

          <button onClick={handleLogin} className="login-button">
            Login
          </button>
        </div>
      </div>
    );
  }

  
  if (userRole === 'admin') {
    return (
      <div className="admin-dashboard">
        <div className="header">
          <div className="header-content">
            <div className="header-left">
              <Shield className="header-icon" />
              <h1 className="header-title">Admin Dashboard</h1>
            </div>
            <div className="header-right">
              <div className="time-display">
                <div className="current-time">{formatTime(currentTime)}</div>
                <div className="current-date">{formatDate(currentTime)}</div>
              </div>
              <button onClick={handleLogout} className="logout-button">
                Logout
              </button>
            </div>
          </div>
        </div>

        <div className="dashboard-content">
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-content">
                <div>
                  <p className="stat-label">Total Records</p>
                  <p className="stat-value">{attendanceData.length}</p>
                </div>
                <Calendar className="stat-icon stat-icon-blue" />
              </div>
            </div>
            
            <div className="stat-card">
              <div className="stat-content">
                <div>
                  <p className="stat-label">Unique Employees</p>
                  <p className="stat-value">
                    {new Set(attendanceData.map(record => record.employee)).size}
                  </p>
                </div>
                <User className="stat-icon stat-icon-green" />
              </div>
            </div>
            
            <div className="stat-card">
              <div className="stat-content">
                <div>
                  <p className="stat-label">Today's Records</p>
                  <p className="stat-value">
                    {attendanceData.filter(record => record.date === new Date().toDateString()).length}
                  </p>
                </div>
                <Clock className="stat-icon stat-icon-orange" />
              </div>
            </div>
            
            <div className="stat-card">
              <div className="stat-content">
                <div>
                  <p className="stat-label">Currently Working</p>
                  <p className="stat-value">
                    {attendanceData.filter(record => record.checkIn && !record.checkOut && record.date === new Date().toDateString()).length}
                  </p>
                </div>
                <Timer className="stat-icon stat-icon-purple" />
              </div>
            </div>
          </div>

          <div className="table-container">
            <div className="table-header">
              <div className="table-title">
                <Calendar className="table-icon" />
                <h2 className="table-heading">Attendance Records</h2>
              </div>
              <div className="table-controls">
                <div className="date-filter">
                  <label className="date-label">View Date:</label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="date-input"
                  />
                </div>
                <button
                  onClick={exportToExcel}
                  disabled={attendanceData.length === 0}
                  className="export-button"
                >
                  <Download className="export-icon" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            <div className="table-wrapper">
              <table className="attendance-table">
                <thead className="table-head">
                  <tr>
                    <th className="table-th">Employee</th>
                    <th className="table-th">Date</th>
                    <th className="table-th">Status</th>
                    <th className="table-th">Check In</th>
                    <th className="table-th">Check Out</th>
                    <th className="table-th">Break Out</th>
                    <th className="table-th">Break In</th>
                    <th className="table-th">Lunch Out</th>
                    <th className="table-th">Lunch In</th>
                    <th className="table-th">Working Hours</th>
                    <th className="table-th">Reason</th>
                  </tr>
                </thead>
                <tbody className="table-body">
                  {getFilteredAttendance().length === 0 ? (
                    <tr>
                      <td colSpan="11" className="no-data">
                        No attendance records for selected date
                      </td>
                    </tr>
                  ) : (
                    getFilteredAttendance().map((record, index) => (
                      <tr key={index} className="table-row">
                        <td className="table-td table-td-name">{record.employee}</td>
                        <td className="table-td table-td-date">{record.date}</td>
                        <td className="table-td">
                          <span className={`status-badge ${getStatusColor(record.status)}`}>
                            {record.status || 'present'}
                          </span>
                        </td>
                        <td className="table-td table-td-time">{record.checkIn || '-'}</td>
                        <td className="table-td table-td-time">{record.checkOut || '-'}</td>
                        <td className="table-td table-td-time">{record.breakOut || '-'}</td>
                        <td className="table-td table-td-time">{record.breakIn || '-'}</td>
                        <td className="table-td table-td-time">{record.lunchOut || '-'}</td>
                        <td className="table-td table-td-time">{record.lunchIn || '-'}</td>
                        <td className="table-td table-td-hours">
                          {calculateWorkingHours(record)}
                        </td>
                        <td className="table-td">{record.reason || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Employee Dashboard
  return (
    <div className="employee-dashboard">
      <div className="header">
        <div className="header-content">
          <div className="header-left">
            <User className="header-icon" />
            <div>
              <h1 className="header-title">Welcome, {currentEmployee}</h1>
              <p className="header-subtitle">Employee Attendance Portal</p>
            </div>
          </div>
          <div className="header-right">
            <div className="time-display">
              <div className="current-time-large">{formatTime(currentTime)}</div>
              <div className="current-date">{formatDate(currentTime)}</div>
            </div>
            <button onClick={handleLogout} className="logout-button">
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="employee-grid">
          <div className="status-card">
            <div className="card-header">
              <Timer className="card-icon" />
              <h2 className="card-title">Current Status</h2>
            </div>
            
            <div className="card-content">
              <div className={`status-badge-large ${getStatusColor(currentStatus)}`}>
                {getStatusText(currentStatus)}
              </div>
              
              {todayRecord && (
                <div className="status-details">
                  <div className="status-row">
                    <span className="status-row-label">Check In:</span>
                    <span className="status-row-value">{todayRecord.checkIn || '-'}</span>
                  </div>
                  <div className="status-row">
                    <span className="status-row-label">Check Out:</span>
                    <span className="status-row-value">{todayRecord.checkOut || '-'}</span>
                  </div>
                  <div className="status-row">
                    <span className="status-row-label">Break Out:</span>
                    <span className="status-row-value">{todayRecord.breakOut || '-'}</span>
                  </div>
                  <div className="status-row">
                    <span className="status-row-label">Break In:</span>
                    <span className="status-row-value">{todayRecord.breakIn || '-'}</span>
                  </div>
                  <div className="status-row">
                    <span className="status-row-label">Lunch Out:</span>
                    <span className="status-row-value">{todayRecord.lunchOut || '-'}</span>
                  </div>
                  <div className="status-row">
                    <span className="status-row-label">Lunch In:</span>
                    <span className="status-row-value">{todayRecord.lunchIn || '-'}</span>
                  </div>
                  <div className="working-hours">
                    <span className="working-hours-label">Working Hours:</span>
                    <span className="working-hours-value">{calculateWorkingHours(todayRecord)}</span>
                  </div>
                  {todayRecord.reason && (
                    <div className="absence-reason">
                      <span className="absence-reason-label">Reason for absence:</span>
                      <p className="absence-reason-text">{todayRecord.reason}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="actions-card">
            <div className="card-header">
              <h2 className="card-title">Time Tracking</h2>
            </div>
            
            <div className="card-content">
              <div className="action-buttons">
                <button
                  onClick={() => handleTimeAction('checkIn')}
                  disabled={currentStatus !== 'out'}
                  className="action-button action-button-checkin"
                >
                  <LogIn className="action-icon" />
                  <span>Check In</span>
                </button>

                <button
                  onClick={() => handleTimeAction('checkOut')}
                  disabled={currentStatus !== 'in'}
                  className="action-button action-button-checkout"
                >
                  <LogOut className="action-icon" />
                  <span>Check Out</span>
                </button>

                <button
                  onClick={() => handleTimeAction('breakOut')}
                  disabled={currentStatus !== 'in'}
                  className="action-button action-button-break-out"
                >
                  <Coffee className="action-icon" />
                  <span>Break Out</span>
                </button>

                <button
                  onClick={() => handleTimeAction('breakIn')}
                  disabled={currentStatus !== 'break'}
                  className="action-button action-button-break-in"
                >
                  <Coffee className="action-icon" />
                  <span>Break In</span>
                </button>

                <button
                  onClick={() => handleTimeAction('lunchOut')}
                  disabled={currentStatus !== 'in'}
                  className="action-button action-button-lunch-out"
                >
                  <Utensils className="action-icon" />
                  <span>Lunch Out</span>
                </button>

                <button
                  onClick={() => handleTimeAction('lunchIn')}
                  disabled={currentStatus !== 'lunch'}
                  className="action-button action-button-lunch-in"
                >
                  <Utensils className="action-icon" />
                  <span>Lunch In</span>
                </button>

                <button
                  onClick={() => setIsUnavailablePopupOpen(true)}
                  disabled={todayRecord}
                  className="action-button action-button-unavailable"
                >
                  <Shield className="action-icon" />
                  <span>Mark as Unavailable</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Unavailable Popup */}
        {isUnavailablePopupOpen && (
          <div className="popup-overlay">
            <div className="popup-content">
              <h3 className="popup-title">Mark as Unavailable</h3>
              <p className="popup-description">Please provide a reason for your absence:</p>
              <textarea
                value={unavailableReason}
                onChange={(e) => setUnavailableReason(e.target.value)}
                rows="4"
                placeholder="Enter your reason..."
                className="popup-textarea"
              ></textarea>
              <div className="popup-actions">
                <button onClick={handleMarkUnavailable} className="popup-button popup-button-submit">
                  Submit
                </button>
                <button onClick={() => setIsUnavailablePopupOpen(false)} className="popup-button popup-button-cancel">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AttendanceTracker;