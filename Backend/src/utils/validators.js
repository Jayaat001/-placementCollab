
// Check whether an email is valid
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Check password length
const isValidPassword = (password) => {
  return typeof password === "string" &&
    password.length >= 6;
};

// Check required fields
const areFieldsPresent = (data, fields) => {
  return fields.every((field) => {
    return (
      data[field] !== undefined &&
      data[field] !== null &&
      String(data[field]).trim() !== ""
    );
  });
};

module.exports = {
  isValidEmail,
  isValidPassword,
  areFieldsPresent
};
