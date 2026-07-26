const axios = require("axios");

const IAM_BASE_URL = process.env.IAM_BASE_URL;
const PROGRAM_MANAGER_BASE_URL = process.env.PROGRAM_MANAGER_BASE_URL;

class AuthController {
  static async signup(req, res) {
    try {
      const iamResponse = await axios.post(
        `${IAM_BASE_URL}/api/auth/signup`,
        req.body
      );

      const { token, user } = iamResponse.data;

      let memberships = [];

      // Only call Program Manager if an invitation exists
      if (req.body.invitationToken) {
    const pmResponse = await axios.get(
  `${PROGRAM_MANAGER_BASE_URL}/api/invitations/my-memberships`,
  {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }
);

        memberships = pmResponse.data.memberships || [];
      }

      return res.status(201).json({
        success: true,
        token,
        user,
        memberships,
      });
    } catch (error) {
      console.error(error.response?.data || error.message);

      return res.status(error.response?.status || 500).json(
        error.response?.data || {
          success: false,
          message: "Signup failed",
        }
      );
    }
  }

  static async verifyOTP(req, res) {
    try {
      // Verify OTP with IAM
      const iamResponse = await axios.post(
        `${IAM_BASE_URL}/api/auth/verify-otp`,
        req.body
      );

      const { token, user } = iamResponse.data;

      // Fetch enterprise memberships from Program Manager
    const pmResponse = await axios.get(
  `${PROGRAM_MANAGER_BASE_URL}/api/invitations/my-memberships`,
  {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }
);

      return res.status(200).json({
        success: true,
        token,
        user,
        memberships: pmResponse.data.memberships || [],
      });
    } catch (error) {
      console.error(error.response?.data || error.message);

      return res.status(error.response?.status || 500).json(
        error.response?.data || {
          success: false,
          message: "Login failed",
        }
      );
    }
  }
}

module.exports = AuthController;