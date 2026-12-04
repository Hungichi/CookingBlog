import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import HomePage from './pages/Home/HomePage';
import ExplorePage from './pages/Explore/ExplorePage';
import CategoriesPage from './pages/Categories/CategoriesPage';
import RecipeDetailPage from './pages/RecipeDetail/RecipeDetailPage';
import FoodStoryDetailPage from './pages/FoodStoryDetail/FoodStoryDetailPage';
import CreatePostPage from './pages/CreatePost/CreatePostPage';
import SavedPosts from './pages/SavedPosts/SavedPosts';
import Notifications from './pages/Notifications/Notifications';
import AdminRoutes from './pages/Admin/AdminRoutes';
import LoginPage from './pages/Auth/LoginPage';
import RegisterPage from './pages/Auth/RegisterPage';
import AboutUsPage from './pages/AboutUs/AboutUsPage';
import ContactUsPage from './pages/ContactUs/ContactUsPage';

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/categories" element={<CategoriesPage />} />
        <Route path="/categories/:id" element={<CategoriesPage />} />
        <Route path="/recipe/:id" element={<RecipeDetailPage />} />
        <Route path="/story/:id" element={<FoodStoryDetailPage />} />
        <Route path="/create" element={<CreatePostPage />} />
        <Route path="/saved" element={<SavedPosts />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/about" element={<AboutUsPage />} />
        <Route path="/contact" element={<ContactUsPage />} />
      </Route>

      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/admin/*" element={<AdminRoutes />} />
    </Routes>
  );
}

export default App;
