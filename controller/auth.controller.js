const axios = require("axios");

const IAM_BASE_URL = process.env.IAM_BASE_URL;
// const PROGRAM_MANAGER_BASE_URL = process.env.PROGRAM_MANAGER_BASE_URL;

class AuthController {
  static async signup(req, res) {
    try {
      console.log("\n========== GATEWAY SIGNUP ==========");
      console.log("Request Body:", req.body);

      console.log("➡️ Calling IAM Signup...");

      const iamResponse = await axios.post(
        `${IAM_BASE_URL}/api/auth/signup`,
        req.body
      );

      console.log("✅ IAM Signup Success");

      const { token, user } = iamResponse.data;

      // =====================================================
      // TODO:
      // Once Program Manager is deployed:
      // 1. Accept invitation (if invitationToken exists)
      // 2. Fetch memberships
      // =====================================================

      console.log("========== SIGNUP COMPLETE ==========\n");

      return res.status(201).json({
        success: true,
        token,
        user,
        memberships: [],
      });
    } catch (error) {
      console.error("\n========== SIGNUP FAILED ==========");
      console.error("Status:", error.response?.status);
      console.error("Message:", error.message);
      console.error("Data:", error.response?.data);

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
      console.log("\n========================================");
      console.log("VERIFY OTP START");
      console.log("========================================");

      console.log("Incoming Body:");
      console.log(req.body);

      console.log("IAM_BASE_URL:", IAM_BASE_URL);

      console.log("\n➡️ STEP 1 : Calling IAM verify OTP...");

      const iamResponse = await axios.post(
        `${IAM_BASE_URL}/api/auth/verify-otp`,
        req.body
      );

      console.log("✅ STEP 1 SUCCESS");

      const { token, user } = iamResponse.data;

      console.log("\nExtracted User:");
      console.log(user);

      console.log("\n➡️ STEP 2 : Returning Login Response");

      // =====================================================
      // TODO:
      // After Program Manager deployment:
      //
      // const pmResponse = await axios.get(
      //   `${PROGRAM_MANAGER_BASE_URL}/api/invitations/my-memberships`,
      //   {
      //     headers: {
      //       Authorization: `Bearer ${token}`,
      //     },
      //   }
      // );
      //
      // memberships = pmResponse.data.memberships || [];
      // =====================================================

      return res.status(200).json({
        success: true,
        token,
        user,
        memberships: [],
      });
    } catch (error) {
      console.log("\n========================================");
      console.log("VERIFY OTP FAILED");
      console.log("========================================");

      console.error("Status:", error.response?.status);
      console.error("Message:", error.message);
      console.error("Data:", error.response?.data);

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