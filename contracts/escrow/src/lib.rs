/*!
 * OrbitPay Escrow Contract v0.2.0
 *
 * Holds funds for a defined freelance agreement and releases them
 * milestone by milestone, only when the client explicitly approves.
 *
 * Security rules enforced on-chain:
 * - Only the payer may fund the escrow.
 * - Only the payer (client) may approve a milestone.
 * - Only the payee may request fund release after approval.
 * - Only the contract executes token transfers — no direct withdrawals.
 * - Each milestone may be released exactly once.
 * - Refund is only possible in FUNDED state with no approvals yet.
 * - All authorization uses Soroban require_auth — no bypass possible.
 *
 * Token amounts are stored as i128 (Soroban SAC standard).
 * For USDC with 7 decimal places: 1 USDC = 10_000_000 i128 units.
 */

#![no_std]

use soroban_sdk::{
    contract, contractimpl, contracttype, token, Address, Env, String, Vec,
};

// ─── Storage Keys ────────────────────────────────────────────────────────────

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Escrow,
}

// ─── Data Types ──────────────────────────────────────────────────────────────

#[contracttype]
#[derive(Clone, PartialEq, Debug)]
pub enum EscrowStatus {
    Created,
    Funded,
    Active,
    Completed,
    Refunded,
}

#[contracttype]
#[derive(Clone, PartialEq, Debug)]
pub enum MilestoneStatus {
    Pending,
    Approved,
    Released,
}

#[contracttype]
#[derive(Clone, Debug)]
pub struct Milestone {
    pub id: u32,
    pub description: String,
    pub amount: i128,
    pub status: MilestoneStatus,
}

#[contracttype]
#[derive(Clone, Debug)]
pub struct EscrowData {
    pub payer: Address,
    pub payee: Address,
    pub token: Address,
    pub total_amount: i128,
    pub funded_amount: i128,
    pub released_amount: i128,
    pub status: EscrowStatus,
    pub milestones: Vec<Milestone>,
    pub next_milestone_id: u32,
}

// ─── Contract ────────────────────────────────────────────────────────────────

#[contract]
pub struct EscrowContract;

#[contractimpl]
impl EscrowContract {
    // ── Initialize ──────────────────────────────────────────────────────────

    /// Set up the escrow agreement. Called once by the payer before funding.
    pub fn initialize(env: Env, payer: Address, payee: Address, token: Address) -> EscrowData {
        if env.storage().instance().has(&DataKey::Escrow) {
            panic!("already initialized");
        }
        payer.require_auth();

        let escrow = EscrowData {
            payer,
            payee,
            token,
            total_amount: 0,
            funded_amount: 0,
            released_amount: 0,
            status: EscrowStatus::Created,
            milestones: Vec::new(&env),
            next_milestone_id: 0,
        };
        env.storage().instance().set(&DataKey::Escrow, &escrow);
        escrow
    }

    // ── Add Milestone ───────────────────────────────────────────────────────

    /// Payer defines a deliverable and its payment amount before funding.
    pub fn add_milestone(env: Env, description: String, amount: i128) -> EscrowData {
        let mut escrow: EscrowData = env
            .storage()
            .instance()
            .get(&DataKey::Escrow)
            .unwrap_or_else(|| panic!("not initialized"));

        escrow.payer.require_auth();

        if escrow.status != EscrowStatus::Created {
            panic!("milestones can only be added before funding");
        }
        if amount <= 0 {
            panic!("milestone amount must be positive");
        }

        let milestone = Milestone {
            id: escrow.next_milestone_id,
            description,
            amount,
            status: MilestoneStatus::Pending,
        };

        escrow.milestones.push_back(milestone);
        escrow.total_amount += amount;
        escrow.next_milestone_id += 1;

        env.storage().instance().set(&DataKey::Escrow, &escrow);
        escrow
    }

    // ── Fund Escrow ─────────────────────────────────────────────────────────

    /// Payer deposits the full agreed amount into the contract.
    /// Requires at least one milestone to be defined first.
    pub fn fund_escrow(env: Env) -> EscrowData {
        let mut escrow: EscrowData = env
            .storage()
            .instance()
            .get(&DataKey::Escrow)
            .unwrap_or_else(|| panic!("not initialized"));

        escrow.payer.require_auth();

        if escrow.status != EscrowStatus::Created {
            panic!("escrow is not in CREATED state");
        }
        if escrow.total_amount <= 0 {
            panic!("add at least one milestone before funding");
        }
        if escrow.milestones.is_empty() {
            panic!("no milestones defined");
        }

        let token_client = token::Client::new(&env, &escrow.token);
        token_client.transfer(
            &escrow.payer,
            &env.current_contract_address(),
            &escrow.total_amount,
        );

        escrow.funded_amount = escrow.total_amount;
        escrow.status = EscrowStatus::Funded;

        env.storage().instance().set(&DataKey::Escrow, &escrow);
        escrow
    }

    // ── Approve Milestone ───────────────────────────────────────────────────

    /// Payer (client) confirms a milestone is complete and authorises release.
    /// Only possible once the escrow is funded.
    pub fn approve_milestone(env: Env, milestone_id: u32) -> EscrowData {
        let mut escrow: EscrowData = env
            .storage()
            .instance()
            .get(&DataKey::Escrow)
            .unwrap_or_else(|| panic!("not initialized"));

        escrow.payer.require_auth();

        if escrow.status != EscrowStatus::Funded && escrow.status != EscrowStatus::Active {
            panic!("escrow must be funded before approving milestones");
        }

        let idx = Self::find_milestone_idx(&escrow, milestone_id);
        let mut milestone = escrow.milestones.get(idx).unwrap();

        if milestone.status != MilestoneStatus::Pending {
            panic!("milestone is not in PENDING state");
        }

        milestone.status = MilestoneStatus::Approved;
        escrow.milestones.set(idx, milestone);
        escrow.status = EscrowStatus::Active;

        env.storage().instance().set(&DataKey::Escrow, &escrow);
        escrow
    }

    // ── Release Funds ───────────────────────────────────────────────────────

    /// Payee (freelancer) claims funds for an approved milestone.
    /// The contract transfers tokens — the payee cannot withdraw directly.
    pub fn release_funds(env: Env, milestone_id: u32) -> EscrowData {
        let mut escrow: EscrowData = env
            .storage()
            .instance()
            .get(&DataKey::Escrow)
            .unwrap_or_else(|| panic!("not initialized"));

        escrow.payee.require_auth();

        let idx = Self::find_milestone_idx(&escrow, milestone_id);
        let mut milestone = escrow.milestones.get(idx).unwrap();

        if milestone.status != MilestoneStatus::Approved {
            panic!("milestone must be APPROVED before release");
        }

        let amount = milestone.amount;

        let token_client = token::Client::new(&env, &escrow.token);
        token_client.transfer(&env.current_contract_address(), &escrow.payee, &amount);

        milestone.status = MilestoneStatus::Released;
        escrow.milestones.set(idx, milestone);
        escrow.funded_amount -= amount;
        escrow.released_amount += amount;

        // Auto-complete when every milestone is released
        let all_released = escrow
            .milestones
            .iter()
            .all(|m| m.status == MilestoneStatus::Released);
        if all_released {
            escrow.status = EscrowStatus::Completed;
        }

        env.storage().instance().set(&DataKey::Escrow, &escrow);
        escrow
    }

    // ── Refund ──────────────────────────────────────────────────────────────

    /// Returns all locked funds to the payer.
    /// Only allowed when the escrow is FUNDED and no milestone has been approved.
    pub fn refund(env: Env) -> EscrowData {
        let mut escrow: EscrowData = env
            .storage()
            .instance()
            .get(&DataKey::Escrow)
            .unwrap_or_else(|| panic!("not initialized"));

        escrow.payer.require_auth();

        if escrow.status != EscrowStatus::Funded {
            panic!("can only refund a FUNDED escrow");
        }

        let any_approved = escrow
            .milestones
            .iter()
            .any(|m| m.status != MilestoneStatus::Pending);
        if any_approved {
            panic!("cannot refund after a milestone has been approved");
        }

        let token_client = token::Client::new(&env, &escrow.token);
        token_client.transfer(
            &env.current_contract_address(),
            &escrow.payer,
            &escrow.funded_amount,
        );

        escrow.funded_amount = 0;
        escrow.status = EscrowStatus::Refunded;

        env.storage().instance().set(&DataKey::Escrow, &escrow);
        escrow
    }

    // ── Read ─────────────────────────────────────────────────────────────────

    /// Read current escrow state. No auth required.
    pub fn get_escrow(env: Env) -> EscrowData {
        env.storage()
            .instance()
            .get(&DataKey::Escrow)
            .unwrap_or_else(|| panic!("not initialized"))
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    fn find_milestone_idx(escrow: &EscrowData, milestone_id: u32) -> u32 {
        escrow
            .milestones
            .iter()
            .position(|m| m.id == milestone_id)
            .unwrap_or_else(|| panic!("milestone {} not found", milestone_id))
            as u32
    }
}

// ─── Tests ───────────────────────────────────────────────────────────────────

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::testutils::Address as _;
    use soroban_sdk::{Address, Env, String};

    // Helper: deploy and initialize a fresh escrow
    fn setup_escrow() -> (Env, EscrowContractClient<'static>, Address, Address, Address) {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register_contract(None, EscrowContract);
        let client = EscrowContractClient::new(&env, &contract_id);

        let payer = Address::generate(&env);
        let payee = Address::generate(&env);
        let token_addr = Address::generate(&env);

        client.initialize(&payer, &payee, &token_addr);

        (env, client, payer, payee, token_addr)
    }

    #[test]
    fn test_initialize_sets_created_status() {
        let (_env, client, _payer, _payee, _token) = setup_escrow();
        let escrow = client.get_escrow();
        assert_eq!(escrow.status, EscrowStatus::Created);
        assert_eq!(escrow.total_amount, 0);
        assert_eq!(escrow.funded_amount, 0);
        assert_eq!(escrow.released_amount, 0);
    }

    #[test]
    #[should_panic(expected = "already initialized")]
    fn test_cannot_initialize_twice() {
        let (_env, client, payer, payee, token) = setup_escrow();
        client.initialize(&payer, &payee, &token); // second call must panic
    }

    #[test]
    fn test_add_milestone_accumulates_total() {
        let (env, client, _payer, _payee, _token) = setup_escrow();
        let d1 = String::from_str(&env, "Design wireframes");
        let d2 = String::from_str(&env, "Build prototype");
        client.add_milestone(&d1, &300_000_000_i128);
        let escrow = client.add_milestone(&d2, &200_000_000_i128);
        assert_eq!(escrow.milestones.len(), 2);
        assert_eq!(escrow.total_amount, 500_000_000_i128);
        assert_eq!(escrow.next_milestone_id, 2);
    }

    #[test]
    #[should_panic(expected = "milestone amount must be positive")]
    fn test_add_milestone_rejects_zero_amount() {
        let (env, client, _payer, _payee, _token) = setup_escrow();
        let d = String::from_str(&env, "Bad milestone");
        client.add_milestone(&d, &0_i128);
    }

    #[test]
    fn test_full_happy_path() {
        let (env, client, _payer, _payee, _token) = setup_escrow();

        // Add two milestones
        let d1 = String::from_str(&env, "Phase 1");
        let d2 = String::from_str(&env, "Phase 2");
        client.add_milestone(&d1, &300_000_000_i128);
        client.add_milestone(&d2, &200_000_000_i128);

        // Fund
        client.fund_escrow();
        let escrow = client.get_escrow();
        assert_eq!(escrow.status, EscrowStatus::Funded);
        assert_eq!(escrow.funded_amount, 500_000_000_i128);

        // Approve milestone 0
        client.approve_milestone(&0_u32);
        let escrow = client.get_escrow();
        assert_eq!(escrow.status, EscrowStatus::Active);
        assert_eq!(
            escrow.milestones.get(0).unwrap().status,
            MilestoneStatus::Approved
        );

        // Release milestone 0
        client.release_funds(&0_u32);
        let escrow = client.get_escrow();
        assert_eq!(escrow.released_amount, 300_000_000_i128);
        assert_eq!(escrow.funded_amount, 200_000_000_i128);
        assert_eq!(
            escrow.milestones.get(0).unwrap().status,
            MilestoneStatus::Released
        );

        // Approve and release milestone 1 → should auto-complete
        client.approve_milestone(&1_u32);
        client.release_funds(&1_u32);
        let escrow = client.get_escrow();
        assert_eq!(escrow.status, EscrowStatus::Completed);
        assert_eq!(escrow.released_amount, 500_000_000_i128);
        assert_eq!(escrow.funded_amount, 0);
    }

    #[test]
    fn test_refund_returns_funds() {
        let (env, client, _payer, _payee, _token) = setup_escrow();
        let d = String::from_str(&env, "Milestone 1");
        client.add_milestone(&d, &100_000_000_i128);
        client.fund_escrow();

        let escrow = client.refund();
        assert_eq!(escrow.status, EscrowStatus::Refunded);
        assert_eq!(escrow.funded_amount, 0);
    }

    #[test]
    #[should_panic(expected = "cannot refund after a milestone has been approved")]
    fn test_cannot_refund_after_approval() {
        let (env, client, _payer, _payee, _token) = setup_escrow();
        let d = String::from_str(&env, "Milestone 1");
        client.add_milestone(&d, &100_000_000_i128);
        client.fund_escrow();
        client.approve_milestone(&0_u32);
        client.refund(); // must panic
    }

    #[test]
    #[should_panic(expected = "milestone must be APPROVED before release")]
    fn test_cannot_release_pending_milestone() {
        let (env, client, _payer, _payee, _token) = setup_escrow();
        let d = String::from_str(&env, "Milestone 1");
        client.add_milestone(&d, &100_000_000_i128);
        client.fund_escrow();
        client.release_funds(&0_u32); // must panic — not yet approved
    }
}
