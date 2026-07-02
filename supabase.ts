import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Appointment, Category, ViewMode } from '../types/database';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  X,
  BookOpen,
  Briefcase,
  Dumbbell,
  User,
  CalendarDays,
} from 'lucide-react';

const iconMap: Record<string, React.ReactNode> = {
  BookOpen: <BookOpen className="w-4 h-4" />,
  Briefcase: <Briefcase className="w-4 h-4" />,
  Dumbbell: <Dumbbell className="w-4 h-4" />,
  User: <User className="w-4 h-4" />,
};

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export function CalendarPage() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [currentDate, setCurrentDate] = useState(new Date());

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category_id: '',
    appointment_date: new Date().toISOString().split('T')[0],
    appointment_time: '09:00',
  });

  useEffect(() => {
    if (user) {
      fetchCategories();
      fetchAppointments();
    }
  }, [user]);

  const fetchCategories = async () => {
    const { data } = await supabase.from('categories').select('*');
    setCategories(data || []);
  };

  const fetchAppointments = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('appointments')
      .select('*, category:categories(*)')
      .eq('user_id', user!.id)
      .order('appointment_date', { ascending: true })
      .order('appointment_time', { ascending: true });
    setAppointments(data || []);
    setLoading(false);
  };

  const openModal = (date?: string) => {
    setEditingAppointment(null);
    setFormData({
      title: '',
      description: '',
      category_id: '',
      appointment_date: date || new Date().toISOString().split('T')[0],
      appointment_time: '09:00',
    });
    setShowModal(true);
  };

  const openEditModal = (appt: Appointment) => {
    setEditingAppointment(appt);
    setFormData({
      title: appt.title,
      description: appt.description || '',
      category_id: appt.category_id || '',
      appointment_date: appt.appointment_date,
      appointment_time: appt.appointment_time,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingAppointment(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    if (editingAppointment) {
      await supabase
        .from('appointments')
        .update({
          title: formData.title,
          description: formData.description || null,
          category_id: formData.category_id || null,
          appointment_date: formData.appointment_date,
          appointment_time: formData.appointment_time,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingAppointment.id);
    } else {
      await supabase.from('appointments').insert({
        user_id: user!.id,
        title: formData.title,
        description: formData.description || null,
        category_id: formData.category_id || null,
        appointment_date: formData.appointment_date,
        appointment_time: formData.appointment_time,
      });
    }

    closeModal();
    fetchAppointments();
  };

  const deleteAppointment = async (id: string) => {
    await supabase.from('appointments').delete().eq('id', id);
    fetchAppointments();
  };

  const navigate = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    if (viewMode === 'day') {
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 1 : -1));
    } else if (viewMode === 'week') {
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    } else {
      newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
    }
    setCurrentDate(newDate);
  };

  const goToToday = () => setCurrentDate(new Date());

  const getAppointmentsForDate = (date: string) => {
    return appointments.filter((a) => a.appointment_date === date);
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    return `${hours}:${minutes}`;
  };

  const getWeekDates = () => {
    const dates: Date[] = [];
    const startOfWeek = new Date(currentDate);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      dates.push(d);
    }
    return dates;
  };

  const getMonthDates = () => {
    const dates: { date: Date; isCurrentMonth: boolean }[] = [];
    const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const lastDay = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    const startPadding = firstDay.getDay();
    const endPadding = 6 - lastDay.getDay();

    for (let i = startPadding; i > 0; i--) {
      const d = new Date(firstDay);
      d.setDate(d.getDate() - i);
      dates.push({ date: d, isCurrentMonth: false });
    }

    for (let d = new Date(firstDay); d <= lastDay; d.setDate(d.getDate() + 1)) {
      dates.push({ date: new Date(d), isCurrentMonth: true });
    }

    for (let i = 1; i <= endPadding; i++) {
      const d = new Date(lastDay);
      d.setDate(d.getDate() + i);
      dates.push({ date: d, isCurrentMonth: false });
    }

    return dates;
  };

  const dateStr = (d: Date) => d.toISOString().split('T')[0];
  const isToday = (d: Date) => dateStr(d) === new Date().toISOString().split('T')[0];

  const getTitle = () => {
    if (viewMode === 'day') {
      return `${currentDate.getDate()} de ${MONTHS[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    } else if (viewMode === 'week') {
      const weekDates = getWeekDates();
      const start = weekDates[0];
      const end = weekDates[6];
      return `${start.getDate()} - ${end.getDate()} de ${MONTHS[end.getMonth()]} ${end.getFullYear()}`;
    }
    return `${MONTHS[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('prev')}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-slate-600 dark:text-slate-300" />
          </button>
          <button
            onClick={goToToday}
            className="px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            Hoje
          </button>
          <button
            onClick={() => navigate('next')}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-slate-600 dark:text-slate-300" />
          </button>
          <h2 className="text-lg font-semibold text-slate-800 dark:text-white ml-2">
            {getTitle()}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-slate-100 dark:bg-slate-700 rounded-lg p-1">
            {(['day', 'week', 'month'] as ViewMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                  viewMode === mode
                    ? 'bg-white dark:bg-slate-600 text-slate-800 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {mode === 'day' ? 'Dia' : mode === 'week' ? 'Semana' : 'Mês'}
              </button>
            ))}
          </div>
          <button
            onClick={() => openModal()}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-teal-500 text-white font-medium rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-xl transition-all"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">Novo Compromisso</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-96 rounded-xl bg-white dark:bg-slate-800 animate-pulse shadow-sm" />
      ) : viewMode === 'day' ? (
        <DayView
          date={currentDate}
          appointments={getAppointmentsForDate(dateStr(currentDate))}
          onEdit={openEditModal}
          onDelete={deleteAppointment}
          onAdd={() => openModal(dateStr(currentDate))}
        />
      ) : viewMode === 'week' ? (
        <WeekView
          weekDates={getWeekDates()}
          appointments={appointments}
          onEdit={openEditModal}
          onDelete={deleteAppointment}
          onAdd={openModal}
          isToday={isToday}
          dateStr={dateStr}
        />
      ) : (
        <MonthView
          dates={getMonthDates()}
          appointments={appointments}
          onEdit={openEditModal}
          onDelete={deleteAppointment}
          onAdd={openModal}
          isToday={isToday}
          dateStr={dateStr}
        />
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
              <h3 className="text-lg font-semibold text-slate-800 dark:text-white">
                {editingAppointment ? 'Editar Compromisso' : 'Novo Compromisso'}
              </h3>
              <button
                onClick={closeModal}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Título *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Descrição
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Data *
                  </label>
                  <input
                    type="date"
                    value={formData.appointment_date}
                    onChange={(e) => setFormData({ ...formData, appointment_date: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Horário *
                  </label>
                  <input
                    type="time"
                    value={formData.appointment_time}
                    onChange={(e) => setFormData({ ...formData, appointment_time: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Categoria
                </label>
                <select
                  value={formData.category_id}
                  onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Sem categoria</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 font-medium rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-blue-500 to-teal-500 text-white font-medium rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-xl transition-all"
                >
                  {editingAppointment ? 'Salvar' : 'Criar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function DayView({
  date,
  appointments,
  onEdit,
  onDelete,
  onAdd,
}: {
  date: Date;
  appointments: Appointment[];
  onEdit: (appt: Appointment) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}) {
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const formatTime = (time: string) => {
    const [h] = time.split(':');
    return parseInt(h);
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
      <div className="max-h-[calc(100vh-240px)] overflow-y-auto">
        <div className="divide-y divide-slate-100 dark:divide-slate-700">
          {hours.map((hour) => {
            const hourAppts = appointments.filter((a) => formatTime(a.appointment_time) === hour);
            return (
              <div key={hour} className="flex min-h-[60px]">
                <div className="w-16 lg:w-20 flex-shrink-0 px-3 py-2 text-sm text-slate-400 border-r border-slate-100 dark:border-slate-700">
                  {hour.toString().padStart(2, '0')}:00
                </div>
                <div className="flex-1 p-2">
                  {hourAppts.length === 0 ? (
                    <button
                      onClick={() => {
                        const today = date.toISOString().split('T')[0];
                        const d = new Date();
                        d.setHours(hour, 0, 0, 0);
                        const t = d.toTimeString().slice(0, 5);
                        const el = document.querySelector(
                          `input[type="time"]`
                        ) as HTMLInputElement;
                        if (el) el.value = t;
                        onAdd();
                      }}
                      className="w-full h-10 rounded-lg border border-dashed border-slate-200 dark:border-slate-600 text-transparent hover:text-slate-400 dark:hover:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-sm transition-all"
                    >
                      Adicionar
                    </button>
                  ) : (
                    <div className="space-y-1">
                      {hourAppts.map((appt) => (
                        <AppointmentCard
                          key={appt.id}
                          appointment={appt}
                          onEdit={onEdit}
                          onDelete={onDelete}
                          compact
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function WeekView({
  weekDates,
  appointments,
  onEdit,
  onDelete,
  onAdd,
  isToday,
  dateStr,
}: {
  weekDates: Date[];
  appointments: Appointment[];
  onEdit: (appt: Appointment) => void;
  onDelete: (id: string) => void;
  onAdd: (date?: string) => void;
  isToday: (d: Date) => boolean;
  dateStr: (d: Date) => string;
}) {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
      <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-700">
        {weekDates.map((date) => (
          <div
            key={dateStr(date)}
            className={`px-2 py-3 text-center border-r last:border-r-0 border-slate-200 dark:border-slate-700 ${
              isToday(date) ? 'bg-blue-50 dark:bg-blue-900/20' : ''
            }`}
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{WEEKDAYS[date.getDay()]}</p>
            <p
              className={`text-sm font-medium mt-1 ${
                isToday(date)
                  ? 'w-7 h-7 mx-auto bg-blue-500 text-white rounded-full flex items-center justify-center'
                  : 'text-slate-800 dark:text-white'
              }`}
            >
              {date.getDate()}
            </p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 max-h-[calc(100vh-300px)] overflow-y-auto">
        {weekDates.map((date) => {
          const dayAppts = appointments.filter((a) => a.appointment_date === dateStr(date));
          return (
            <div
              key={dateStr(date)}
              className={`min-h-[100px] p-2 border-r last:border-r-0 border-slate-100 dark:border-slate-700 ${
                isToday(date) ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''
              }`}
            >
              {dayAppts.length === 0 ? (
                <button
                  onClick={() => onAdd(dateStr(date))}
                  className="w-full h-full min-h-[60px] rounded-lg border border-dashed border-slate-200 dark:border-slate-600 text-transparent hover:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm transition-all"
                >
                  +
                </button>
              ) : (
                <div className="space-y-1">
                  {dayAppts.map((appt) => (
                    <AppointmentCard
                      key={appt.id}
                      appointment={appt}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      compact
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MonthView({
  dates,
  appointments,
  onEdit,
  onDelete,
  onAdd,
  isToday,
  dateStr,
}: {
  dates: { date: Date; isCurrentMonth: boolean }[];
  appointments: Appointment[];
  onEdit: (appt: Appointment) => void;
  onDelete: (id: string) => void;
  onAdd: (date?: string) => void;
  isToday: (d: Date) => boolean;
  dateStr: (d: Date) => string;
}) {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
      <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-700">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="px-2 py-3 text-center text-sm font-medium text-slate-500 dark:text-slate-400 border-r last:border-r-0 border-slate-200 dark:border-slate-700"
          >
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {dates.map(({ date, isCurrentMonth }) => {
          const dayAppts = appointments.filter((a) => a.appointment_date === dateStr(date));
          return (
            <div
              key={dateStr(date)}
              className={`min-h-[80px] lg:min-h-[100px] p-1 border-r last:border-r-0 border-b border-slate-100 dark:border-slate-700 ${
                !isCurrentMonth ? 'bg-slate-50 dark:bg-slate-900' : ''
              } ${isToday(date) ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}
            >
              <div className="flex items-center justify-between mb-1">
                <span
                  className={`text-sm font-medium ${
                    isToday(date)
                      ? 'w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center'
                      : isCurrentMonth
                      ? 'text-slate-800 dark:text-white'
                      : 'text-slate-400 dark:text-slate-600'
                  }`}
                >
                  {date.getDate()}
                </span>
                {dayAppts.length === 0 && isCurrentMonth && (
                  <button
                    onClick={() => onAdd(dateStr(date))}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 opacity-0 hover:opacity-100 transition-opacity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="space-y-0.5">
                {dayAppts.slice(0, 3).map((appt) => (
                  <button
                    key={appt.id}
                    onClick={() => onEdit(appt)}
                    className="w-full text-left px-1.5 py-0.5 rounded text-xs truncate"
                    style={{ backgroundColor: appt.category?.color + '30' || '#E2E8F0' }}
                  >
                    <span style={{ color: appt.category?.color || '#475569' }}>
                      {appt.appointment_time.slice(0, 5)} {appt.title}
                    </span>
                  </button>
                ))}
                {dayAppts.length > 3 && (
                  <p className="text-xs text-slate-400 px-1.5">+{dayAppts.length - 3} mais</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AppointmentCard({
  appointment,
  onEdit,
  onDelete,
  compact = false,
}: {
  appointment: Appointment;
  onEdit: (appt: Appointment) => void;
  onDelete: (id: string) => void;
  compact?: boolean;
}) {
  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    return `${hours}:${minutes}`;
  };

  if (compact) {
    return (
      <button
        onClick={() => onEdit(appointment)}
        className="w-full text-left p-2 rounded-lg text-xs"
        style={{ backgroundColor: appointment.category?.color + '20' || '#E2E8F0' }}
      >
        <p className="font-medium truncate" style={{ color: appointment.category?.color || '#475569' }}>
          {formatTime(appointment.appointment_time)} {appointment.title}
        </p>
      </button>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-3">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-medium text-slate-800 dark:text-white">{appointment.title}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {formatTime(appointment.appointment_time)}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onEdit(appointment)}
            className="p-1.5 text-slate-400 hover:text-blue-500"
          >
            Editar
          </button>
          <button
            onClick={() => onDelete(appointment.id)}
            className="p-1.5 text-slate-400 hover:text-red-500"
          >
            Excluir
          </button>
        </div>
      </div>
    </div>
  );
}
