use stylus_sdk::{alloy_primitives::U256, prelude::*};

sol_storage! {
  #[entrypoint]
  pub struct Counter {
    uint256 number;
  }
}

#[public]
impl Counter {
  pub fn number(&self) -> Result<U256, Vec<u8>> {
    Ok(self.number.get())
  }

  pub fn set_number(&mut self, new_number: U256) -> Result<(), Vec<u8>> {
    self.number.set(new_number);
    Ok(())
  }

  pub fn increment(&mut self) -> Result<(), Vec<u8>> {
    self.number.set(self.number.get() + U256::from(1));
    Ok(())
  }
}
