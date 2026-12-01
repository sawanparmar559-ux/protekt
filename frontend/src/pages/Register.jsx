import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';
import Alert from '../components/Alert';

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    date_of_birth: '',
    phone_number: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setLoading(true);

    try {
      await api.post('/auth/register/', form);
      navigate('/login');
    } catch (err) {
      if (err.response && err.response.data) {
        setErrors(err.response.data);
      } else {
        setErrors({ detail: 'Could not connect to the server.' });
      }
    } finally {
      setLoading(false);
    }
  };

  const fieldError = (name) =>
    errors[name] ? (
      <p className="mt-1 text-sm text-danger">
        {Array.isArray(errors[name]) ? errors[name].join(' ') : errors[name]}
      </p>
    ) : null;

  const field = (name, label, props = {}) => (
    <div>
      <label htmlFor={name} className="label">
        {label}
      </label>
      <input
        id={name}
        name={name}
        className="input"
        value={form[name]}
        onChange={handleChange}
        {...props}
      />
      {fieldError(name)}
    </div>
  );

  return (
    <div className="mx-auto max-w-md py-12">
      <h1 className="text-3xl font-bold">Create an account</h1>
      <p className="mt-1 text-muted">You must be 18 or older to sign up.</p>

      <form onSubmit={handleSubmit} className="card mt-6 space-y-4 p-6">
        {errors.detail && <Alert>{errors.detail}</Alert>}

        {field('username', 'Username', { required: true })}
        {field('email', 'Email', { type: 'email', required: true })}
        {field('password', 'Password', { type: 'password', required: true })}

        <div className="grid gap-4 sm:grid-cols-2">
          {field('first_name', 'First name')}
          {field('last_name', 'Last name')}
        </div>

        {field('date_of_birth', 'Date of birth', { type: 'date', required: true })}
        {field('phone_number', 'Mobile number', { type: 'tel' })}

        <button type="submit" disabled={loading} className="btn btn-primary w-full">
          {loading ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand underline">
          Log in
        </Link>
      </p>
    </div>
  );
}

export default Register;
