import api from './api';

// Noi dung trang About Us: { mission, stats, ... } (co the rong neu DB chua co)
export const getAbout = () => api.get('/about').then((res) => res.data);

// Gui form lien he: { name, email, subject, message }
export const sendContact = (body) => api.post('/contact', body).then((res) => res.data);