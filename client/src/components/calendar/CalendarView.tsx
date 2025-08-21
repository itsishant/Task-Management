import React, { useEffect, useRef, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { fetchTasks } from '../../services/taskService';
import type { Task, TaskStatus } from '../../types';

const statusColors: Record<TaskStatus, string> = {
  'Pending': '#f59e0b',     // yellow-500
  'In Progress': '#3b82f6', // blue-500
  'Completed': '#10b981'    // green-500
};

const CalendarView: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const calendarRef = useRef<FullCalendar>(null);

  useEffect(() => {
    const loadTasks = async () => {
      try {
        setLoading(true);
        const data = await fetchTasks();
        setTasks(data);
      } catch (err) {
        setError('Failed to load tasks. Please try again.');
        console.error('Error fetching tasks:', err);
      } finally {
        setLoading(false);
      }
    };

    loadTasks();
  }, []);

  const events = tasks.map(task => ({
    id: task._id,
    title: task.title,
    start: task.dueDate || new Date(),
    end: task.dueDate ? new Date(new Date(task.dueDate).getTime() + 60 * 60 * 1000) : undefined,
    allDay: !task.dueDate || !task.dueDate.includes('T'),
    color: statusColors[task.status] || '#6b7280', // Default to gray if status not found
    extendedProps: {
      description: task.description,
      status: task.status,
      assignedTo: typeof task.assignedTo === 'object' && task.assignedTo !== null ? task.assignedTo.name : 'Unassigned',
    },
  }));

  const renderEventContent = (eventInfo: any) => {
    return (
      <div className="p-1 overflow-hidden">
        <div className="font-medium truncate">{eventInfo.event.title}</div>
        <div className="text-xs truncate">
          {eventInfo.timeText && <span className="mr-2">{eventInfo.timeText}</span>}
          <span className="inline-block w-2 h-2 rounded-full mr-1" 
                style={{ backgroundColor: eventInfo.event.backgroundColor }}></span>
          {eventInfo.event.extendedProps.status}
        </div>
      </div>
    );
  };

  const handleEventClick = (clickInfo: any) => {
    const event = clickInfo.event;
    alert(
      `Task: ${event.title}\n` +
      `Status: ${event.extendedProps.status}\n` +
      `Assigned To: ${event.extendedProps.assignedTo}\n` +
      `Description: ${event.extendedProps.description || 'No description'}`
    );
  };

  const handleDateClick = (arg: any) => {
    // In a real app, you might want to open a modal to create a new task
    console.log('Date clicked:', arg.dateStr);
  };

  if (loading) {
    return <div className="text-center py-8">Loading calendar...</div>;
  }

  if (error) {
    return <div className="text-red-600 p-4 bg-red-50 rounded-md">{error}</div>;
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Task Calendar</h2>
        <div className="flex space-x-2">
          <div className="flex items-center">
            <span className="w-3 h-3 rounded-full bg-yellow-500 mr-1"></span>
            <span className="text-sm text-gray-600 mr-4">Pending</span>
          </div>
          <div className="flex items-center">
            <span className="w-3 h-3 rounded-full bg-blue-500 mr-1"></span>
            <span className="text-sm text-gray-600 mr-4">In Progress</span>
          </div>
          <div className="flex items-center">
            <span className="w-3 h-3 rounded-full bg-green-500 mr-1"></span>
            <span className="text-sm text-gray-600">Completed</span>
          </div>
        </div>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay'
          }}
          events={events}
          eventContent={renderEventContent}
          eventClick={handleEventClick}
          dateClick={handleDateClick}
          editable={false}
          selectable={true}
          selectMirror={true}
          dayMaxEvents={true}
          height="auto"
          eventTimeFormat={{
            hour: 'numeric',
            minute: '2-digit',
            meridiem: 'short',
            hour12: true
          }}
          eventClassNames="cursor-pointer"
          eventDisplay="block"
          eventDidMount={(info) => {
            // Add tooltip
            info.el.setAttribute('title', info.event.title);
          }}
        />
      </div>
    </div>
  );
};

export default CalendarView;
