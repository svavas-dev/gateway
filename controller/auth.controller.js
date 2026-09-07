const axios = require("axios");

const IAM_BASE_URL = process.env.IAM_BASE_URL;
const PROGRAM_MANAGER_BASE_URL = process.env.PROGRAM_MANAGER_BASE_URL;
const EVENT_MANAGER_BASE_URL = process.env.EVENT_MANAGER_BASE_URL;

class AuthController {

  /* =========================================================
     SIGNUP
  ========================================================= */

  static async signup(req, res) {

    try {

      console.log("\n========== GATEWAY SIGNUP ==========");

      const sanitizedSignup = { ...req.body };
      if (sanitizedSignup.password) sanitizedSignup.password = "[REDACTED]";
      if (sanitizedSignup.confirmPassword) sanitizedSignup.confirmPassword = "[REDACTED]";
      console.log("Incoming Signup Request:", sanitizedSignup);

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
        ).catch(() => { /* ignore if token isn't a program manager token */ });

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

        console.log("✅ PM Memberships:");
        console.log(memberships);

        console.log("\n➡️ STEP 3b : Accepting event invitation (if applicable) and fetching event memberships...");

        await axios.post(
          `${EVENT_MANAGER_BASE_URL}/api/events/internal/invitations/accept`,
          {
            token: req.body.invitationToken,
            iamUserId: user.id
          }
        ).catch(() => { /* ignore if token isn't an event token */ });

        const emResponse = await axios.get(
          `${EVENT_MANAGER_BASE_URL}/api/events/my-memberships`,
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        ).catch(() => ({ data: { memberships: [] } }));

        const eventMemberships = emResponse.data.memberships || [];
        console.log("✅ EM Memberships:");
        console.log(eventMemberships);

        // Combine them if needed, or send as a single array. 
        // For simplicity, we just concatenate them or send as separate fields.
        memberships = [...memberships, ...eventMemberships];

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

    const sanitizedOtp = { ...req.body };
    if (sanitizedOtp.otp) sanitizedOtp.otp = "[REDACTED]";
    console.log("Verify OTP Request for:", sanitizedOtp.loginId || sanitizedOtp.email || "[Unknown ID]");

    /* =====================================================
       STEP 1 : VERIFY OTP WITH IAM
    ===================================================== */

    const iamResponse = await axios.post(
      `${IAM_BASE_URL}/api/auth/verify-otp`,
      req.body
    );

    console.log("✅ IAM VERIFIED");

    const { token, user } = iamResponse.data;


    /* =====================================================
       STEP 2 : FETCH PROGRAM MANAGER MEMBERSHIPS
    ===================================================== */

    console.log("➡️ Fetching Program Manager memberships...");

    let memberships = [];

    try {

      const pmResponse = await axios.get(
        `${PROGRAM_MANAGER_BASE_URL}/api/invitations/my-memberships`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          },
          timeout: 5000
        }
      );

      memberships = pmResponse.data.memberships || [];

      console.log("✅ PM Memberships:");
      console.log(memberships);

    } catch (pmError) {

      console.error(
        "⚠️ Program Manager unavailable:",
        pmError.response?.data || pmError.message
      );

      // Don't block login
      memberships = [];

    }


    /* =====================================================
       STEP 3 : EVENT MANAGER
       OPTIONAL
    ===================================================== */

    const eventManagerEnabled =
      process.env.ENABLE_EVENT_MANAGER === "true";

    if (eventManagerEnabled) {

      console.log("➡️ Event Manager enabled. Fetching memberships...");

      try {

        const emResponse = await axios.get(
          `${EVENT_MANAGER_BASE_URL}/api/events/my-memberships`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            },
            timeout: 5000
          }
        );

        const eventMemberships =
          emResponse.data.memberships || [];

        console.log("✅ EM Memberships:");
        console.log(eventMemberships);

        memberships = [
          ...memberships,
          ...eventMemberships
        ];

      } catch (emError) {

        console.error(
          "⚠️ Event Manager unavailable:",
          emError.response?.data || emError.message
        );

        // Ignore EM failure
      }

    } else {

      console.log(
        "⏭️ Event Manager disabled. Skipping EM membership lookup."
      );

    }


    /* =====================================================
       STEP 4 : LOGIN COMPLETE
    ===================================================== */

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

    console.error(
      error.response?.data || error.message
    );

    return res.status(
      error.response?.status || 500
    ).json(
      error.response?.data || {
        success: false,
        message: "Login failed"
      }
    );

  }

}

  /* =========================================================
     LOGIN (EMAIL/USERNAME + PASSWORD)
  ========================================================= */

  static async login(req, res) {

    try {

      console.log("\n========================================");
      console.log("PASSWORD LOGIN START");
      console.log("========================================");

      const sanitizedLogin = { ...req.body };
      if (sanitizedLogin.password) sanitizedLogin.password = "[REDACTED]";
      console.log("Login Request for:", sanitizedLogin.loginId || sanitizedLogin.email || "[Unknown ID]");

      /* =====================================================
         STEP 1 : AUTHENTICATE WITH IAM
      ===================================================== */

      const iamResponse = await axios.post(
        `${IAM_BASE_URL}/api/auth/login`,
        req.body
      );

      console.log("✅ IAM AUTHENTICATED");

      const { token, user } = iamResponse.data;

      /* =====================================================
         STEP 2 : FETCH PROGRAM MANAGER MEMBERSHIPS
      ===================================================== */

      console.log("➡️ Fetching Program Manager memberships...");

      let memberships = [];

      try {

        const pmResponse = await axios.get(
          `${PROGRAM_MANAGER_BASE_URL}/api/invitations/my-memberships`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            },
            timeout: 5000
          }
        );

        memberships = pmResponse.data.memberships || [];

        console.log("✅ PM Memberships:");
        console.log(memberships);

      } catch (pmError) {

        console.error(
          "⚠️ Program Manager unavailable:",
          pmError.response?.data || pmError.message
        );

        // Don't block login
        memberships = [];

      }

      /* =====================================================
         STEP 3 : EVENT MANAGER (OPTIONAL)
      ===================================================== */

      const eventManagerEnabled =
        process.env.ENABLE_EVENT_MANAGER === "true";

      if (eventManagerEnabled) {

        console.log("➡️ Event Manager enabled. Fetching memberships...");

        try {

          const emResponse = await axios.get(
            `${EVENT_MANAGER_BASE_URL}/api/events/my-memberships`,
            {
              headers: {
                Authorization: `Bearer ${token}`
              },
              timeout: 5000
            }
          );

          const eventMemberships =
            emResponse.data.memberships || [];

          console.log("✅ EM Memberships:");
          console.log(eventMemberships);

          memberships = [
            ...memberships,
            ...eventMemberships
          ];

        } catch (emError) {

          console.error(
            "⚠️ Event Manager unavailable:",
            emError.response?.data || emError.message
          );

          // Ignore EM failure
        }

      } else {

        console.log(
          "⏭️ Event Manager disabled. Skipping EM membership lookup."
        );

      }

      /* =====================================================
         STEP 4 : LOGIN COMPLETE
      ===================================================== */

      console.log("========================================");
      console.log("PASSWORD LOGIN COMPLETE");
      console.log("========================================");

      return res.status(200).json({
        success: true,
        token,
        user,
        memberships
      });

    } catch (error) {

      console.log("========================================");
      console.log("PASSWORD LOGIN FAILED");
      console.log("========================================");

      console.error(
        error.response?.data || error.message
      );

      return res.status(
        error.response?.status || 500
      ).json(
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
      ).catch(() => { /* ignore if token isn't a program manager token */ });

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

      let memberships =
        pmResponse.data.memberships || [];

      console.log("Updated PM memberships:");
      console.log(memberships);

      console.log("\n➡️ STEP 3 : Accepting event invitation (if applicable) and fetching event memberships...");

      await axios.post(
        `${EVENT_MANAGER_BASE_URL}/api/events/internal/invitations/accept`,
        {
          token: invitationToken,
          iamUserId
        }
      ).catch(() => { /* ignore if token isn't an event token */ });

      const emResponse = await axios.get(
        `${EVENT_MANAGER_BASE_URL}/api/events/my-memberships`,
        {
          headers: { Authorization: authHeader }
        }
      ).catch(() => ({ data: { memberships: [] } }));

      const eventMemberships = emResponse.data.memberships || [];
      console.log("Updated EM memberships:");
      console.log(eventMemberships);

      memberships = [...memberships, ...eventMemberships];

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