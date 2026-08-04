const axios = require("axios");

const IAM_BASE_URL = process.env.IAM_BASE_URL;
const PROGRAM_MANAGER_BASE_URL = process.env.PROGRAM_MANAGER_BASE_URL;

class AuthController {

  /* =========================================================
     SIGNUP
  ========================================================= */

  static async signup(req, res) {

    try {

      console.log("\n========== GATEWAY SIGNUP ==========");

      console.log("Incoming Body:");
      console.log(req.body);

      /* =====================================================
         STEP 1 : CREATE USER IN IAM
      ===================================================== */

      console.log("\n➡️ STEP 1 : Calling IAM Signup...");

      const iamResponse = await axios.post(
        `${IAM_BASE_URL}/api/auth/signup`,
        req.body
      );

      console.log("✅ STEP 1 SUCCESS");

      const { token, user } = iamResponse.data;

      let memberships = [];

      /* =====================================================
         STEP 2 : ACCEPT INVITATION (OPTIONAL)
      ===================================================== */

      if (req.body.invitationToken) {

        console.log("\n➡️ STEP 2 : Accepting invitation...");

        await axios.post(
          `${PROGRAM_MANAGER_BASE_URL}/api/invitations/internal/invitations/accept`,
          {
            token: req.body.invitationToken,
            iamUserId: user.id
          }
        );

        console.log("✅ Invitation accepted.");

        /* =====================================================
           STEP 3 : FETCH MEMBERSHIPS
        ===================================================== */

        console.log("\n➡️ STEP 3 : Fetching memberships...");

        const pmResponse = await axios.get(
          `${PROGRAM_MANAGER_BASE_URL}/api/invitations/my-memberships`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        memberships = pmResponse.data.memberships || [];

        console.log("✅ Memberships:");
        console.log(memberships);

      } else {

        console.log("\nNo invitation token supplied.");

      }

      console.log("\n========== SIGNUP COMPLETE ==========\n");

      return res.status(201).json({
        success: true,
        token,
        user,
        memberships
      });

    } catch (error) {

      console.error("\n========== SIGNUP FAILED ==========");

      console.error(error.response?.data || error.message);

      return res.status(error.response?.status || 500).json(
        error.response?.data || {
          success: false,
          message: "Signup failed"
        }
      );

    }

  }

  /* =========================================================
     VERIFY OTP
  ========================================================= */

  static async verifyOTP(req, res) {

    try {

      console.log("\n========================================");
      console.log("VERIFY OTP START");
      console.log("========================================");

      console.log(req.body);

      /* =====================================================
         STEP 1 : VERIFY OTP
      ===================================================== */

      const iamResponse = await axios.post(
        `${IAM_BASE_URL}/api/auth/verify-otp`,
        req.body
      );

      console.log("✅ IAM VERIFIED");

      const { token, user } = iamResponse.data;

      /* =====================================================
         STEP 2 : FETCH MEMBERSHIPS
      ===================================================== */

      console.log("➡️ Fetching memberships...");

      const pmResponse = await axios.get(
        `${PROGRAM_MANAGER_BASE_URL}/api/invitations/my-memberships`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const memberships =
        pmResponse.data.memberships || [];

      console.log("Memberships:");
      console.log(memberships);

      console.log("========================================");
      console.log("VERIFY OTP COMPLETE");
      console.log("========================================");

      return res.status(200).json({

        success: true,

        token,

        user,

        memberships

      });

    } catch (error) {

      console.log("========================================");
      console.log("VERIFY OTP FAILED");
      console.log("========================================");

      console.error(error.response?.data || error.message);

      return res.status(error.response?.status || 500).json(
        error.response?.data || {
          success: false,
          message: "Login failed"
        }
      );

    }

  }

  /* =========================================================
     ACCEPT INVITATION (ALREADY LOGGED IN USER)
  ========================================================= */

  static async acceptInvite(req, res) {

    try {

      console.log("\n========================================");
      console.log("ACCEPT INVITE START");
      console.log("========================================");

      const {

        token: invitationToken

      } = req.body;

      if (!invitationToken) {

        return res.status(400).json({

          success: false,

          message: "Invitation token is required."

        });

      }

      const iamUserId = req.user.id;

      console.log("IAM User:", iamUserId);

      /* =====================================================
         STEP 1 : ACCEPT INVITATION
      ===================================================== */

      await axios.post(
        `${PROGRAM_MANAGER_BASE_URL}/api/invitations/internal/invitations/accept`,
        {
          token: invitationToken,
          iamUserId
        }
      );

      console.log("✅ Invitation accepted.");

      /* =====================================================
         STEP 2 : FETCH UPDATED MEMBERSHIPS
      ===================================================== */

      const authHeader = req.headers.authorization;

      const pmResponse = await axios.get(
        `${PROGRAM_MANAGER_BASE_URL}/api/invitations/my-memberships`,
        {
          headers: {
            Authorization: authHeader
          }
        }
      );

      const memberships =
        pmResponse.data.memberships || [];

      console.log("Updated memberships:");
      console.log(memberships);

      console.log("========================================");
      console.log("ACCEPT INVITE COMPLETE");
      console.log("========================================");

      return res.status(200).json({

        success: true,

        message: "Invitation accepted successfully.",

        memberships

      });

    } catch (error) {

      console.log("========================================");
      console.log("ACCEPT INVITE FAILED");
      console.log("========================================");

      console.error(error.response?.data || error.message);

      return res.status(error.response?.status || 500).json(
        error.response?.data || {
          success: false,
          message: "Failed to accept invitation."
        }
      );

    }

  }

}

module.exports = AuthController;