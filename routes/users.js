const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const passport = require('passport');
const validator = require('validator');
const jwt = require('jsonwebtoken');

// Load User model
const User = require('../models/User');
const { forwardAuthenticated } = require('../config/auth');

// Login Page
router.get('/login', forwardAuthenticated, (req, res) => {
  res.render('login', {
    errors: [],
    email: '',
    password: ''
  });
});

// Register Page
router.get('/register', forwardAuthenticated, (req, res) => {
  res.render('register', {
    errors: [],
    name: '',
    email: '',
    password: '',
    password2: ''
  });
});

// Register
router.post('/register', (req, res) => {
  const { name, email, password, password2 } = req.body;
  let errors = [];

  // Basic validations
  if (!name || !email || !password || !password2) {
    errors.push({ msg: 'Please enter all fields' });
  }

  if (!validator.isEmail(email)) {
    errors.push({ msg: 'Please enter a valid email' });
  }

  if (password !== password2) {
    errors.push({ msg: 'Passwords do not match' });
  }

  if (password.length < 6) {
    errors.push({ msg: 'Password must be at least 6 characters' });
  }

  if (errors.length > 0) {
    return res.render('register', {
      errors,
      name,
      email,
      password,
      password2
    });
  }

  // Check if user exists
  User.findOne({ email: email }).then(user => {
    if (user) {
      errors.push({ msg: 'Email already exists' });
      return res.render('register', {
        errors,
        name,
        email,
        password,
        password2
      });
    }

    const newUser = new User({
      name,
      email,
      password
    });

    bcrypt.genSalt(10, (err, salt) => {
      if (err) throw err;
      bcrypt.hash(newUser.password, salt, (err, hash) => {
        if (err) throw err;
        newUser.password = hash;
        newUser
          .save()
          .then(() => {
            req.flash('success_msg', 'You are now registered and can log in');
            res.redirect('/users/login');
          })
          .catch(err => console.log(err));
      });
    });
  });
});

// Login
router.post('/login', (req, res, next) => {
  passport.authenticate('local', (err, user, info) => {
    if (err) return next(err);
    if (!user) {
      req.flash('error_msg', 'Invalid credentials');
      return res.redirect('/users/login');
    }

    req.logIn(user, (err) => {
      if (err) return next(err);

      // Generate JWT token (optional)
      const token = jwt.sign(
        { id: user._id },
        process.env.JWT_SECRET || 'yoursecret',
        { expiresIn: '1h' }
      );

      // Send token in cookie (adjust secure flag for production)
      res.cookie('token', token, { httpOnly: true, secure: false });

      res.redirect('/dashboard');
    });
  })(req, res, next);
});

// Logout
router.get('/logout', (req, res, next) => {
  req.logout(function(err) {
    if (err) { return next(err); }
    req.flash('success_msg', 'You are logged out');
    res.redirect('/users/login');
  });
});

module.exports = router;
