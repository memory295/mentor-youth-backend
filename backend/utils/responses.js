const successResponse = (res, data = {}, statusCode = 200) => {
  const response = {
    success: true,
    data: Array.isArray(data) ? data : (data.data || data)
  };
  return res.status(statusCode).json(response);
};


const errorResponse = (res, message = 'Error occurred', statusCode = 400, errors = null) => {
  res.status(statusCode).json({
    success: false,
    message,
    errors
  });
};

module.exports = {
  successResponse,
  errorResponse
};