// ---------------------------------------------------------------------
// CONFIG — fill these in before deploying
// ---------------------------------------------------------------------
const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";       // e.g. https://xxxx.supabase.co
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
const QUALTRICS_SURVEY_BASE_URL = "https://baylor.qualtrics.com/jfe/form/YOUR_SURVEY_ID";
const RAFFLE_TITLE = "Enter the Raffle"; // shown at the top of the form/already stages
// ---------------------------------------------------------------------

document.querySelectorAll(".raffle-title").forEach((el) => {
  el.textContent = RAFFLE_TITLE;
});

const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const states = {
  form: document.getElementById("formState"),
  already: document.getElementById("alreadyState"),
  success: document.getElementById("successState"),
  bonus: document.getElementById("bonusState"),
  bonusConfirmed: document.getElementById("bonusConfirmedState"),
  error: document.getElementById("errorState"),
};

function showOnly(...keys) {
  Object.entries(states).forEach(([key, el]) => {
    el.classList.toggle("hidden", !keys.includes(key));
  });
}

function showError(message) {
  document.getElementById("errorMessage").textContent = message || "Please try again in a moment.";
  showOnly("error");
}

// -----------------------------------------------------------------
// Entry form submission
// -----------------------------------------------------------------
const form = document.getElementById("entryForm");
const submitBtn = document.getElementById("submitBtn");
const nameInput = document.getElementById("nameInput");
const emailInput = document.getElementById("emailInput");
const nameField = document.getElementById("nameField");
const emailField = document.getElementById("emailField");
const nameError = document.getElementById("nameError");
const emailError = document.getElementById("emailError");

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = nameInput.value.trim();
  const email = emailInput.value.trim().toLowerCase();

  let valid = true;
  if (!name) {
    nameError.style.display = "block";
    nameField.classList.add("has-error");
    valid = false;
  } else {
    nameError.style.display = "none";
    nameField.classList.remove("has-error");
  }
  if (!isValidEmail(email)) {
    emailError.style.display = "block";
    emailField.classList.add("has-error");
    valid = false;
  } else {
    emailError.style.display = "none";
    emailField.classList.remove("has-error");
  }
  if (!valid) return;

  submitBtn.disabled = true;
  submitBtn.innerHTML = '<span class="spinner"></span>Entering...';

  try {
    const { data, error } = await supabase
      .from("raffle_entries")
      .insert({ name, email })
      .select()
      .single();

    if (error) {
      // Postgres unique_violation code
      if (error.code === "23505") {
        document.getElementById("alreadyMessage").innerHTML =
          `We found an entry for <strong>${email}</strong>. One entry per person keeps things fair — good luck!`;
        showOnly("already");
      } else {
        console.error(error);
        showError("We couldn't submit your entry. Please try again.");
      }
      return;
    }

    // Store entry id locally so we can update it after the survey redirect
    localStorage.setItem("raffle_entry_id", data.id);
    localStorage.setItem("raffle_entry_email", email);

    document.getElementById("successName").textContent = name.split(" ")[0] || "friend";
    showOnly("success", "bonus");
  } catch (err) {
    console.error(err);
    showError("We couldn't submit your entry. Please check your connection and try again.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Enter Raffle";
  }
});

// -----------------------------------------------------------------
// Bonus entry flow
// -----------------------------------------------------------------
document.getElementById("surveyBtn").addEventListener("click", () => {
  const entryId = localStorage.getItem("raffle_entry_id");
  if (!entryId) return;

  // Pass entry_id into Qualtrics as an embedded data field via URL param.
  // In Qualtrics: Survey Flow > Embedded Data > field name "entry_id",
  // set from URL. Then on End of Survey, redirect to:
  //   https://YOUR-SITE-URL/?entry_id=${e://Field/entry_id}
  const surveyUrl = `${QUALTRICS_SURVEY_BASE_URL}?entry_id=${encodeURIComponent(entryId)}`;
  window.location.href = surveyUrl;
});

document.getElementById("skipBonusBtn").addEventListener("click", () => {
  showOnly("success");
  document.getElementById("successSub").textContent = "You're all set. Good luck!";
});

document.getElementById("retryBtn").addEventListener("click", () => {
  window.location.href = window.location.pathname;
});

// -----------------------------------------------------------------
// Handle return from Qualtrics: ?entry_id=<uuid> in the URL
// -----------------------------------------------------------------
async function handleBonusReturn() {
  const params = new URLSearchParams(window.location.search);
  const entryId = params.get("entry_id");
  if (!entryId) return false;

  try {
    const { error } = await supabase
      .from("raffle_entries")
      .update({ bonus_claimed: true, bonus_entries: 5 })
      .eq("id", entryId)
      .eq("bonus_claimed", false); // prevents re-claiming if link is reused

    if (error) {
      console.error(error);
      showError("We couldn't confirm your bonus entries. Please contact the organizer.");
      return true;
    }

    localStorage.removeItem("raffle_entry_id");
    localStorage.removeItem("raffle_entry_email");
    showOnly("bonusConfirmed");

    // Clean the URL so a refresh doesn't re-trigger this
    window.history.replaceState({}, document.title, window.location.pathname);
    return true;
  } catch (err) {
    console.error(err);
    showError("We couldn't confirm your bonus entries. Please contact the organizer.");
    return true;
  }
}

// -----------------------------------------------------------------
// Init
// -----------------------------------------------------------------
(async function init() {
  const handledReturn = await handleBonusReturn();
  if (handledReturn) return;

  // If this device already has a stored entry_id, resume at the bonus step
  const existingEntryId = localStorage.getItem("raffle_entry_id");
  if (existingEntryId) {
    showOnly("success", "bonus");
    return;
  }

  showOnly("form");
})();
