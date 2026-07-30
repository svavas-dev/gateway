const axios = require("axios");

const IAM_BASE_URL = process.env.IAM_BASE_URL;
const PROGRAM_MANAGER_BASE_URL = process.env.PROGRAM_MANAGER_BASE_URL;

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

      let memberships = [];

      if (req.body.invitationToken) {
        console.log("➡️ Invitation token found. Fetching memberships...");

        try {
          const pmResponse = await axios.get(
            `${PROGRAM_MANAGER_BASE_URL}/api/invitations/my-memberships`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          memberships = pmResponse.data.memberships || [];

          console.log("✅ Memberships:", memberships);
        } catch (err) {
          console.error("❌ Program Manager Error");
          console.error("Status:", err.response?.status);
          console.error("Data:", err.response?.data);
          console.error("Message:", err.message);
          throw err;
        }
      }

      console.log("========== SIGNUP COMPLETE ==========\n");

      return res.status(201).json({
        success: true,
        token,
        user,
        memberships,
      });
    } catch (error) {
      console.error("\n========== SIGNUP FAILED ==========");
      console.error("Status:", error.response?.status);
      console.error("Message:", error.message);
      console.error("Data:", error.response?.data);
      console.error("Stack:", error.stack);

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

      console.log("\nIAM_BASE_URL:", IAM_BASE_URL);
      console.log("PROGRAM_MANAGER_BASE_URL:", PROGRAM_MANAGER_BASE_URL);

      console.log("\n➡️ STEP 1 : Calling IAM verify OTP...");

      const iamResponse = await axios.post(
        `${IAM_BASE_URL}/api/auth/verify-otp`,
        req.body
      );

      console.log("✅ STEP 1 SUCCESS");

      console.log("\nIAM Response:");
      console.log(iamResponse.data);

      const { token, user } = iamResponse.data;

      console.log("\nExtracted Token:");
      console.log(token);

      console.log("\nExtracted User:");
      console.log(user);

      console.log("\n➡️ STEP 2 : Calling Program Manager...");

      const pmResponse = await axios.get(
        `${PROGRAM_MANAGER_BASE_URL}/api/invitations/my-memberships`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      console.log("✅ STEP 2 SUCCESS");

      console.log("\nProgram Manager Response:");
      console.log(pmResponse.data);

      console.log("\n➡️ STEP 3 : Returning Login Response");

      return res.status(200).json({
        success: true,
        token,
        user,
        memberships: pmResponse.data.memberships || [],
      });

    } catch (error) {

      console.log("\n========================================");
      console.log("VERIFY OTP FAILED");
      console.log("========================================");

      console.error("Axios Status:");
      console.error(error.response?.status);

      console.error("\nAxios Data:");
      console.error(error.response?.data);

      console.error("\nAxios Message:");
      console.error(error.message);

      console.error("\nAxios Code:");
      console.error(error.code);

      console.error("\nStack:");
      console.error(error.stack);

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