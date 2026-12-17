/*!
 * OrbitPay Escrow Contract
 *
 * Holds funds for a defined freelance agreement and releases them
 * milestone by milestone, only when the client explicitly approves.
 *
 * Security rules enforced on-chain:
 * - Only the payer may fund the escrow.
 * - Only the designated client may approve a milestone.
 * - Only the contract releases locked funds to the payee.
 * - Each milestone can be released exactly once.
 * - Refund is only possible in CREATED or FUNDED state without approvals.
 * - All authorization uses Soroban's require_auth — no bypass possible.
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
#[derive(Clone, PartialEq)]
pub enum EscrowStatus {
    Created,
    Funded,
    Active,
    Completed,
    Refunded,
}

#[contracttype]
#[derive(Clone, PartialEq)]
pub enum MilestoneStatus {
    Pending,
    Approved,
    Released,
}

#[contracttype]
#[derive(Clone)]
pub struct Milestone {
    pub id: u32,
    pub description: String,
    pub amount: i128,
    pub status: MilestoneStatus,
}

#[contracttype]
#[derive(Clone)]
pub struct EscrowData {
    pub payer: Address,
    pub payee: Address,
    pub token: Address,
    pub total_amount: i128,
    pub funded_amount: i128,
    pub status: EscrowStatus,
    pub milestones: Vec<Milestone>,
    pub next_milestone_id: u32,
}

// ─── Contract ────────────────────────────────────────────────────────────────

#[contract]
pub struct EscrowContract;

#[contractimpl]
impl EscrowContract {
    /// Initialize the escrow agreement.
    /// Must be called once by the payer before funding.
    pub fn initialize(env: Env, payer: Address, payee: Address, token: Address) -> EscrowData {
        // Ensure this can only be called once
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
            status: EscrowStatus::Created,
            milestones: Vec::new(&env),
            next_milestone_id: 0,
        };

        env.storage().instance().set(&DataKey::Escrow, &escrow);
        escrow
    }

    /// Add a milestone to the agreement (payer only, before funding).
    pub fn add_milestone(env: Env, description: String, amount: i128) -> EscrowData {
        let mut escrow: EscrowData = env.storage().instance().get(&DataKey::Escrow).unwrap();

        escrow.payer.require_auth();

        if escrow.status != EscrowStatus::Created {
            panic!("can only add milestones before funding");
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

    /// Fund the escrow by transferring the total agreed amount.
    /// Payer authorizes the token transfer.
    pub fn fund_escrow(env: Env) -> EscrowData {
        let mut escrow: EscrowData = env.storage().instance().get(&DataKey::Escrow).unwrap();

        escrow.payer.require_auth();

        if escrow.status != EscrowStatus::Created {
            panic!("escrow is not in CREATED state");
        }
        if escrow.total_amount <= 0 {
            panic!("add at least one milestone before funding");
        }

        let token_client = token::Client::new(&env, &escrow.token);
        token_client.transfer(&escrow.payer, &env.current_contract_address(), &escrow.total_amount);

        escrow.funded_amount = escrow.total_amount;
        escrow.status = EscrowStatus::Funded;

        env.storage().instance().set(&DataKey::Escrow, &escrow);
        escrow
    }

    /// Client approves a completed milestone.
    /// Only the payer (client) may call this.
    pub fn approve_milestone(env: Env, milestone_id: u32) -> EscrowData {
        let mut escrow: EscrowData = env.storage().instance().get(&DataKey::Escrow).unwrap();

        escrow.payer.require_auth();

        if escrow.status != EscrowStatus::Funded && escrow.status != EscrowStatus::Active {
            panic!("escrow must be funded before approving milestones");
        }

        let idx = escrow
            .milestones
            .iter()
            .position(|m| m.id == milestone_id)
            .expect("milestone not found") as u32;

        let mut milestone = escrow.milestones.get(idx).unwrap();

        if milestone.status != MilestoneStatus::Pending {
            panic!("milestone already approved or released");
        }

        milestone.status = MilestoneStatus::Approved;
        escrow.milestones.set(idx, milestone);
        escrow.status = EscrowStatus::Active;

        env.storage().instance().set(&DataKey::Escrow, &escrow);
        escrow
    }

    /// Release funds for an approved milestone to the payee.
    /// Only the contract executes the transfer — no manual overrides.
    pub fn release_funds(env: Env, milestone_id: u32) -> EscrowData {
        let mut escrow: EscrowData = env.storage().instance().get(&DataKey::Escrow).unwrap();

        // Payee requests release of approved milestone
        escrow.payee.require_auth();

        let idx = escrow
            .milestones
            .iter()
            .position(|m| m.id == milestone_id)
            .expect("milestone not found") as u32;

        let mut milestone = escrow.milestones.get(idx).unwrap();

        if milestone.status != MilestoneStatus::Approved {
            panic!("milestone must be approved before release");
        }

        let amount = milestone.amount;

        let token_client = token::Client::new(&env, &escrow.token);
        token_client.transfer(&env.current_contract_address(), &escrow.payee, &amount);

        milestone.status = MilestoneStatus::Released;
        escrow.milestones.set(idx, milestone);
        escrow.funded_amount -= amount;

        // If all milestones released, mark complete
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

    /// Refund remaining funds to payer.
    /// Only possible if no milestone has been approved yet.
    pub fn refund(env: Env) -> EscrowData {
        let mut escrow: EscrowData = env.storage().instance().get(&DataKey::Escrow).unwrap();

        escrow.payer.require_auth();

        if escrow.status != EscrowStatus::Funded {
            panic!("can only refund a funded escrow with no approvals");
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

    /// Read current escrow state without modifying it.
    pub fn get_escrow(env: Env) -> EscrowData {
        env.storage().instance().get(&DataKey::Escrow).unwrap()
    }
}

// ─── Tests ───────────────────────────────────────────────────────────────────

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::testutils::{Address as _, AuthorizedFunction, AuthorizedInvocation};
    use soroban_sdk::{token, Address, Env, String};

    #[test]
    fn test_initialize() {
        let env = Env::default();
        let contract_id = env.register_contract(None, EscrowContract);
        let client = EscrowContractClient::new(&env, &contract_id);

        let payer = Address::generate(&env);
        let payee = Address::generate(&env);
        let token = Address::generate(&env);

        env.mock_all_auths();

        let escrow = client.initialize(&payer, &payee, &token);
        assert_eq!(escrow.status, EscrowStatus::Created);
        assert_eq!(escrow.total_amount, 0);
    }

    #[test]
    fn test_add_milestone() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register_contract(None, EscrowContract);
        let client = EscrowContractClient::new(&env, &contract_id);

        let payer = Address::generate(&env);
        let payee = Address::generate(&env);
        let token = Address::generate(&env);

        client.initialize(&payer, &payee, &token);

        let desc = String::from_str(&env, "Design wireframes");
        let escrow = client.add_milestone(&desc, &500_000_000_i128); // 500 USDC in stroops

        assert_eq!(escrow.milestones.len(), 1);
        assert_eq!(escrow.total_amount, 500_000_000_i128);
    }
}
